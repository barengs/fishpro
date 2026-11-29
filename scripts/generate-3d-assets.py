#!/usr/bin/env python3
"""
Generator aset 3D PBR realistis untuk landing page FishPro (/onboard):
- ship_raw.glb       : Kapal ikan realistis (lambung merah/putih, dek kayu/baja, wheelhouse kaca, tiang radar, derrick)
- dock_scale_raw.glb : Dermaga pelabuhan beton + tiang pancang bawah air + bollard + peti ikan + timbangan digital IoT
- fish_raw.glb       : Ikan pelagis anatomis (badan fusiform, sirip lengkap, tekstur sisik PBR)
- sunset_sea.hdr     : Environment map Radiance HDR senja
- sand_albedo.webp, sand_normal.webp, sand_roughness.webp : Tekstur PBR pasir dasar laut
- onboard-fallback.webp : Gambar statis fallback bila WebGL tidak tersedia
"""

import io
import json
import math
import os
import struct
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAW_DIR = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fishpro_raw_3d"
PUBLIC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public"))

os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs(os.path.join(PUBLIC_DIR, "models"), exist_ok=True)
os.makedirs(os.path.join(PUBLIC_DIR, "textures"), exist_ok=True)
os.makedirs(os.path.join(PUBLIC_DIR, "images"), exist_ok=True)


# ---------------------------------------------------------------------------
# GLB Builder Helpers (GLTF 2.0 spec-compliant)
# ---------------------------------------------------------------------------
class GlbBuilder:
    def __init__(self):
        self.bin_data = bytearray()
        self.buffer_views = []
        self.accessors = []
        self.images = []
        self.textures = []
        self.samplers = [
            {"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}
        ]
        self.materials = []
        self.meshes = []
        self.nodes = []

    def _align4(self):
        rem = len(self.bin_data) % 4
        if rem:
            self.bin_data.extend(b"\x00" * (4 - rem))

    def _add_bv(self, raw_bytes: bytes, target: int | None = None) -> int:
        self._align4()
        offset = len(self.bin_data)
        self.bin_data.extend(raw_bytes)
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(self.buffer_views)
        self.buffer_views.append(bv)
        return idx

    def add_image_png(self, img: Image.Image) -> int:
        buf = io.BytesIO()
        img.save(buf, format="PNG", optimize=True)
        bv_idx = self._add_bv(buf.getvalue())
        img_idx = len(self.images)
        self.images.append({"bufferView": bv_idx, "mimeType": "image/png"})
        tex_idx = len(self.textures)
        self.textures.append({"sampler": 0, "source": img_idx})
        return tex_idx

    def add_material(
        self,
        name: str,
        base_color=(1.0, 1.0, 1.0, 1.0),
        metallic=0.0,
        roughness=0.5,
        base_tex: int | None = None,
        normal_tex: int | None = None,
        normal_scale=1.0,
        emissive=(0.0, 0.0, 0.0),
        double_sided=False,
    ) -> int:
        pbr = {
            "baseColorFactor": [float(c) for c in base_color],
            "metallicFactor": float(metallic),
            "roughnessFactor": float(roughness),
        }
        if base_tex is not None:
            pbr["baseColorTexture"] = {"index": base_tex}
        mat = {
            "name": name,
            "pbrMetallicRoughness": pbr,
        }
        if normal_tex is not None:
            mat["normalTexture"] = {"index": normal_tex, "scale": float(normal_scale)}
        if any(e > 0 for e in emissive):
            mat["emissiveFactor"] = [float(e) for e in emissive]
        if double_sided:
            mat["doubleSided"] = True
        idx = len(self.materials)
        self.materials.append(mat)
        return idx

    def add_mesh(
        self,
        name: str,
        primitives_data: list[tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, int]],
    ) -> int:
        """Each primitive: (positions [N,3] f32, normals [N,3] f32, uvs [N,2] f32, indices [M] u32, mat_idx)"""
        primitives = []
        for pos, norm, uv, idx_arr, mat_idx in primitives_data:
            pos = np.asarray(pos, dtype=np.float32)
            norm = np.asarray(norm, dtype=np.float32)
            uv = np.asarray(uv, dtype=np.float32)
            idx_arr = np.asarray(idx_arr, dtype=np.uint32)

            pos_bv = self._add_bv(pos.tobytes(), 34962)
            norm_bv = self._add_bv(norm.tobytes(), 34962)
            uv_bv = self._add_bv(uv.tobytes(), 34962)
            idx_bv = self._add_bv(idx_arr.tobytes(), 34963)

            pos_acc = len(self.accessors)
            self.accessors.append(
                {
                    "bufferView": pos_bv,
                    "componentType": 5126,
                    "count": int(len(pos)),
                    "type": "VEC3",
                    "min": [float(x) for x in pos.min(axis=0)],
                    "max": [float(x) for x in pos.max(axis=0)],
                }
            )
            norm_acc = len(self.accessors)
            self.accessors.append(
                {
                    "bufferView": norm_bv,
                    "componentType": 5126,
                    "count": int(len(norm)),
                    "type": "VEC3",
                }
            )
            uv_acc = len(self.accessors)
            self.accessors.append(
                {
                    "bufferView": uv_bv,
                    "componentType": 5126,
                    "count": int(len(uv)),
                    "type": "VEC2",
                }
            )
            idx_acc = len(self.accessors)
            self.accessors.append(
                {
                    "bufferView": idx_bv,
                    "componentType": 5125,
                    "count": int(len(idx_arr)),
                    "type": "SCALAR",
                }
            )

            primitives.append(
                {
                    "attributes": {
                        "POSITION": pos_acc,
                        "NORMAL": norm_acc,
                        "TEXCOORD_0": uv_acc,
                    },
                    "indices": idx_acc,
                    "material": mat_idx,
                }
            )

        mesh_idx = len(self.meshes)
        self.meshes.append({"name": name, "primitives": primitives})
        return mesh_idx

    def add_node(self, name: str, mesh_idx: int, translation=(0.0, 0.0, 0.0)) -> int:
        idx = len(self.nodes)
        node = {"name": name, "mesh": mesh_idx}
        if any(abs(v) > 1e-6 for v in translation):
            node["translation"] = [float(v) for v in translation]
        self.nodes.append(node)
        return idx

    def save_glb(self, out_path: str):
        self._align4()
        gltf = {
            "asset": {"version": "2.0", "generator": "FishPro PBR Asset Pipeline"},
            "scene": 0,
            "scenes": [{"nodes": list(range(len(self.nodes)))}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "materials": self.materials,
            "accessors": self.accessors,
            "bufferViews": self.buffer_views,
            "buffers": [{"byteLength": len(self.bin_data)}],
        }
        if self.textures:
            gltf["textures"] = self.textures
            gltf["images"] = self.images
            gltf["samplers"] = self.samplers

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_length = 12 + 8 + len(json_bytes) + 8 + len(self.bin_data)
        with open(out_path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total_length))
            f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
            f.write(json_bytes)
            f.write(struct.pack("<II", len(self.bin_data), 0x004E4942))
            f.write(self.bin_data)


# ---------------------------------------------------------------------------
# Geometry Helpers
# ---------------------------------------------------------------------------
def compute_smooth_normals(pos: np.ndarray, idx: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(pos, dtype=np.float32)
    tris = idx.reshape(-1, 3)
    v0 = pos[tris[:, 0]]
    v1 = pos[tris[:, 1]]
    v2 = pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens[lens < 1e-8] = 1.0
    return (normals / lens).astype(np.float32)


def make_box(
    cx: float, cy: float, cz: float, sx: float, sy: float, sz: float, bevel: float = 0.0
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    # 6 faces with proper flat normals + UVs
    faces = [
        ((0, 0, 1), (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)),
        ((0, 0, -1), (hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)),
        ((1, 0, 0), (hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)),
        ((-1, 0, 0), (-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)),
        ((0, 1, 0), (-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)),
        ((0, -1, 0), (-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)),
    ]
    pos, norm, uv, idx = [], [], [], []
    for n, p0, p1, p2, p3 in faces:
        base = len(pos)
        for p, t in zip((p0, p1, p2, p3), ((0, 0), (1, 0), (1, 1), (0, 1))):
            pos.append((p[0] + cx, p[1] + cy, p[2] + cz))
            norm.append(n)
            uv.append(t)
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return (
        np.array(pos, dtype=np.float32),
        np.array(norm, dtype=np.float32),
        np.array(uv, dtype=np.float32),
        np.array(idx, dtype=np.uint32),
    )


def make_cylinder(
    p0: tuple[float, float, float],
    p1: tuple[float, float, float],
    r0: float,
    r1: float,
    segs: int = 16,
    cap: bool = True,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    a = np.array(p0, dtype=np.float32)
    b = np.array(p1, dtype=np.float32)
    axis = b - a
    length = float(np.linalg.norm(axis))
    if length < 1e-6:
        return make_box(a[0], a[1], a[2], r0 * 2, r0 * 2, r0 * 2)
    up = axis / length
    ref = np.array([0, 0, 1], dtype=np.float32) if abs(up[2]) < 0.9 else np.array([1, 0, 0], dtype=np.float32)
    t1 = np.cross(up, ref)
    t1 /= np.linalg.norm(t1)
    t2 = np.cross(up, t1)

    pos, uv, idx = [], [], []
    for ring_i, (center, rad, v_coord) in enumerate([(a, r0, 0.0), (b, r1, 1.0)]):
        for s in range(segs + 1):
            ang = (s / segs) * math.pi * 2
            dir_v = math.cos(ang) * t1 + math.sin(ang) * t2
            pos.append(center + dir_v * rad)
            uv.append((s / segs, v_coord))

    stride = segs + 1
    for s in range(segs):
        i0 = s
        i1 = s + 1
        i2 = stride + s
        i3 = stride + s + 1
        idx.extend([i0, i2, i1, i1, i2, i3])

    pos_arr = np.array(pos, dtype=np.float32)
    uv_arr = np.array(uv, dtype=np.float32)
    idx_arr = np.array(idx, dtype=np.uint32)
    norm_arr = compute_smooth_normals(pos_arr, idx_arr)

    if cap:
        parts = [(pos_arr, norm_arr, uv_arr, idx_arr)]
        for center, rad, cap_n, flip in [(a, r0, -up, True), (b, r1, up, False)]:
            c_idx = 0
            c_pos = [center]
            c_norm = [cap_n]
            c_uv = [(0.5, 0.5)]
            c_tri = []
            for s in range(segs + 1):
                ang = (s / segs) * math.pi * 2
                dir_v = math.cos(ang) * t1 + math.sin(ang) * t2
                c_pos.append(center + dir_v * rad)
                c_norm.append(cap_n)
                c_uv.append((0.5 + 0.5 * math.cos(ang), 0.5 + 0.5 * math.sin(ang)))
            for s in range(segs):
                if flip:
                    c_tri.extend([c_idx, s + 2, s + 1])
                else:
                    c_tri.extend([c_idx, s + 1, s + 2])
            parts.append(
                (
                    np.array(c_pos, dtype=np.float32),
                    np.array(c_norm, dtype=np.float32),
                    np.array(c_uv, dtype=np.float32),
                    np.array(c_tri, dtype=np.uint32),
                )
            )
        return merge_parts(parts)
    return pos_arr, norm_arr, uv_arr, idx_arr


def merge_parts(
    parts: list[tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]]
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    all_pos, all_norm, all_uv, all_idx = [], [], [], []
    offset = 0
    for pos, norm, uv, idx in parts:
        all_pos.append(pos)
        all_norm.append(norm)
        all_uv.append(uv)
        all_idx.append(idx + offset)
        offset += len(pos)
    return (
        np.vstack(all_pos).astype(np.float32),
        np.vstack(all_norm).astype(np.float32),
        np.vstack(all_uv).astype(np.float32),
        np.concatenate(all_idx).astype(np.uint32),
    )


# ---------------------------------------------------------------------------
# Procedural Texture Generators
# ---------------------------------------------------------------------------
def make_normal_from_height(h: np.ndarray, strength: float = 2.0) -> Image.Image:
    dx = np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)
    dy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack(
        [
            ((nx * inv) * 0.5 + 0.5) * 255.0,
            ((ny * inv) * 0.5 + 0.5) * 255.0,
            ((nz * inv) * 0.5 + 0.5) * 255.0,
        ],
        axis=-1,
    )
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB")


def generate_sand_textures():
    size = 512
    rng = np.random.default_rng(42)
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    u = (x / size) * 2.0 * math.pi
    v = (y / size) * 2.0 * math.pi

    # Multi-frequency seabed sand ripples + fine quartz grain
    ripple1 = np.sin(u * 5.0 + np.sin(v * 2.0) * 0.7) * 0.45
    ripple2 = np.sin(u * 11.0 - v * 3.0) * 0.18
    grain = rng.normal(0.0, 0.16, (size, size)).astype(np.float32)
    height = ripple1 + ripple2 + grain

    # Albedo: cool deep marine sand tones
    base = 122.0 + height * 22.0
    albedo = np.stack(
        [base * 0.86, base * 0.84, base * 0.74], axis=-1
    )
    albedo_img = Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8), mode="RGB")
    normal_img = make_normal_from_height(height, strength=2.4)
    rough = np.clip(222.0 - height * 28.0, 170, 250).astype(np.uint8)
    rough_img = Image.fromarray(rough, mode="L")

    tex_dir = os.path.join(PUBLIC_DIR, "textures")
    albedo_img.save(os.path.join(tex_dir, "sand_albedo.webp"), "WEBP", quality=86)
    normal_img.save(os.path.join(tex_dir, "sand_normal.webp"), "WEBP", quality=88)
    rough_img.save(os.path.join(tex_dir, "sand_roughness.webp"), "WEBP", quality=85)


def generate_ocean_day_hdr():
    """Generates a 512x256 Radiance RGBE (.hdr) clear coastal daylight sky + ocean reflection map."""
    w, h = 512, 256
    j = np.arange(h, dtype=np.float32)[:, None]
    i = np.arange(w, dtype=np.float32)[None, :]
    theta = (j + 0.5) / h * math.pi
    phi = (i + 0.5) / w * 2.0 * math.pi

    dx = -np.cos(phi) * np.sin(theta)
    dy = np.cos(theta)
    dz = -np.sin(phi) * np.sin(theta)

    sun = np.array([-0.32, 0.46, -0.83], dtype=np.float32)
    sun /= np.linalg.norm(sun)
    sun_dot = np.clip(dx * sun[0] + dy * sun[1] + dz * sun[2], 0.0, 1.0)

    sky_mask = (dy >= 0.0).astype(np.float32)
    elev = np.clip(dy, 0.0, 1.0)
    horizon_t = np.exp(-elev * 4.5)

    # Clear maritime blue sky with crisp horizon haze and daylight sun
    r = 0.14 + 0.42 * horizon_t + 0.65 * (sun_dot ** 12) + 18.0 * (sun_dot ** 260)
    g = 0.34 + 0.48 * horizon_t + 0.62 * (sun_dot ** 12) + 17.2 * (sun_dot ** 260)
    b = 0.72 + 0.34 * horizon_t + 0.48 * (sun_dot ** 10) + 15.5 * (sun_dot ** 260)

    # Lower hemisphere (ocean blue reflections)
    sea_r = 0.03 + 0.12 * (sun_dot ** 10)
    sea_g = 0.11 + 0.14 * (sun_dot ** 10)
    sea_b = 0.26 + 0.16 * (sun_dot ** 8)

    hdr = np.stack(
        [
            r * sky_mask + sea_r * (1.0 - sky_mask),
            g * sky_mask + sea_g * (1.0 - sky_mask),
            b * sky_mask + sea_b * (1.0 - sky_mask),
        ],
        axis=-1,
    )

    max_c = np.max(hdr, axis=-1)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    valid = max_c >= 1e-32
    mantissa, exp = np.frexp(max_c[valid])
    scale = (mantissa * 256.0) / max_c[valid]
    rgbe[valid, 0] = np.clip(hdr[valid, 0] * scale, 0, 255).astype(np.uint8)
    rgbe[valid, 1] = np.clip(hdr[valid, 1] * scale, 0, 255).astype(np.uint8)
    rgbe[valid, 2] = np.clip(hdr[valid, 2] * scale, 0, 255).astype(np.uint8)
    rgbe[valid, 3] = np.clip(exp + 128, 0, 255).astype(np.uint8)

    out_hdr = os.path.join(PUBLIC_DIR, "textures", "ocean_day_sky.hdr")
    with open(out_hdr, "wb") as f:
        f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n")
        f.write(f"-Y {h} +X {w}\n".encode("ascii"))
        f.write(rgbe.tobytes())


def generate_fallback_webp():
    """Clear coastal daylight ocean fallback image (1440x810) for non-WebGL browsers."""
    w, h = 1440, 810
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    horizon_y = 0.56
    img_arr = np.zeros((h, w, 3), dtype=np.float32)

    sky = y < horizon_y
    sky_t = np.clip((horizon_y - y) / horizon_y, 0.0, 1.0)
    sun_dist = np.sqrt(((x - 0.70) * 1.4) ** 2 + ((y - 0.34) * 2.0) ** 2)
    glow = np.exp(-sun_dist * 2.8)

    sr = 22 + 95 * (1 - sky_t) ** 1.7 + 115 * glow
    sg = 68 + 112 * (1 - sky_t) ** 1.6 + 110 * glow
    sb = 148 + 92 * (1 - sky_t) ** 1.4 + 85 * glow

    sea_t = np.clip((y - horizon_y) / (1.0 - horizon_y), 0.0, 1.0)
    wave = np.sin(x * 75.0 + y * 90.0) * np.sin(y * 160.0 - x * 24.0)
    glint = np.exp(-((x - 0.70) ** 2) * 20.0) * np.clip(wave * 0.5 + 0.5, 0, 1) * (1 - sea_t * 0.65)

    wr = 12 + 28 * (1 - sea_t) + 185 * glint
    wg = 42 + 64 * (1 - sea_t) + 195 * glint
    wb = 96 + 88 * (1 - sea_t) + 170 * glint

    img_arr[:, :, 0] = np.where(sky, sr, wr)
    img_arr[:, :, 1] = np.where(sky, sg, wg)
    img_arr[:, :, 2] = np.where(sky, sb, wb)

    pil_img = Image.fromarray(np.clip(img_arr, 0, 255).astype(np.uint8), mode="RGB")
    draw = ImageDraw.Draw(pil_img, "RGBA")
    draw.polygon([(920, 462), (1055, 462), (1046, 480), (930, 480)], fill=(158, 38, 32, 235))
    draw.rectangle([948, 434, 998, 462], fill=(238, 244, 252, 225))
    draw.rectangle([1080, 444, 1440, 468], fill=(48, 62, 86, 245))
    pil_img = pil_img.filter(ImageFilter.GaussianBlur(radius=0.5))
    pil_img.save(os.path.join(PUBLIC_DIR, "images", "onboard-fallback.webp"), "WEBP", quality=86)


def make_hull_paint_normal() -> Image.Image:
    size = 256
    rng = np.random.default_rng(7)
    y, x = np.mgrid[0:size, 0:size]
    plates = ((y % 64 < 2) | (x % 128 < 2)).astype(np.float32) * 0.35
    micro = rng.normal(0, 0.08, (size, size)).astype(np.float32)
    return make_normal_from_height(plates + micro, strength=1.4)


def make_concrete_textures() -> tuple[Image.Image, Image.Image]:
    size = 256
    rng = np.random.default_rng(19)
    noise = rng.normal(0, 1.0, (size, size)).astype(np.float32)
    # Smooth multi-scale aggregate
    img_l = Image.fromarray(np.clip(128 + noise * 28, 0, 255).astype(np.uint8), mode="L")
    img_blur = np.asarray(img_l.filter(ImageFilter.GaussianBlur(radius=2.0)), dtype=np.float32) / 255.0
    h = (img_blur * 0.7 + (noise * 0.08))
    albedo = np.stack([72 + h * 34, 80 + h * 34, 92 + h * 34], axis=-1)
    return (
        Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8), mode="RGB"),
        make_normal_from_height(h, strength=1.8),
    )


def make_fish_skin_texture() -> Image.Image:
    w, h = 256, 128
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v = y / (h - 1)  # 0 dorsal -> 1 belly (wrapped around)
    u = x / (w - 1)  # 0 tail -> 1 head

    # Symmetrical around circumference: dorsal at v=0.0/1.0, belly at v=0.5
    dorsal_dist = np.abs(np.cos(v * math.pi))  # 1 at top/bottom, 0 at lateral midline
    is_top = np.sin(v * 2.0 * math.pi) >= 0

    # Deep tuna/mackerel steel blue on top, silver flank, pearlescent belly
    r = np.where(is_top, 28 + (1 - dorsal_dist) * 155, 195 + dorsal_dist * 35)
    g = np.where(is_top, 56 + (1 - dorsal_dist) * 145, 206 + dorsal_dist * 30)
    b = np.where(is_top, 92 + (1 - dorsal_dist) * 130, 218 + dorsal_dist * 24)

    # Subtle pelagic vertical bars on upper flank
    bars = np.sin(u * 42.0) * np.exp(-((v - 0.18) ** 2) * 35.0)
    r -= np.clip(bars * 24, -10, 24)
    g -= np.clip(bars * 22, -10, 22)
    b -= np.clip(bars * 18, -10, 18)

    # Fine scale diamond micro-pattern
    scales = np.sin(u * 140.0) * np.sin(v * 90.0) * 6.0
    rgb = np.stack([r + scales, g + scales, b + scales], axis=-1)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), mode="RGB")


# ---------------------------------------------------------------------------
# 1. Realistic Fishing Vessel (ship_raw.glb)
# ---------------------------------------------------------------------------
def build_ship_glb(out_path: str):
    gb = GlbBuilder()
    hull_n_tex = gb.add_image_png(make_hull_paint_normal())

    mat_red = gb.add_material("HullRed", (0.66, 0.14, 0.12, 1.0), metallic=0.22, roughness=0.38, normal_tex=hull_n_tex, normal_scale=0.6)
    mat_dark = gb.add_material("AntiFouling", (0.08, 0.10, 0.15, 1.0), metallic=0.18, roughness=0.52, normal_tex=hull_n_tex, normal_scale=0.5)
    mat_white = gb.add_material("SuperstructureWhite", (0.93, 0.95, 0.98, 1.0), metallic=0.12, roughness=0.34, normal_tex=hull_n_tex, normal_scale=0.35)
    mat_deck = gb.add_material("WorkingDeck", (0.21, 0.25, 0.31, 1.0), metallic=0.15, roughness=0.76, normal_tex=hull_n_tex, normal_scale=0.8)
    mat_glass = gb.add_material("BridgeGlass", (0.04, 0.09, 0.17, 1.0), metallic=0.9, roughness=0.06)
    mat_steel = gb.add_material("MarineSteel", (0.76, 0.80, 0.86, 1.0), metallic=0.88, roughness=0.24)
    mat_navy = gb.add_material("BridgeTrim", (0.06, 0.13, 0.26, 1.0), metallic=0.25, roughness=0.4)
    mat_lamp = gb.add_material("DeckLamp", (1.0, 0.85, 0.55, 1.0), metallic=0.1, roughness=0.2, emissive=(1.0, 0.78, 0.42))

    # Loft smooth fishing vessel hull along Z (-5.6 stern to +5.6 bow)
    stations = 24
    ring_pts = 15  # port gunwale -> keel -> starboard gunwale
    hull_red_parts, hull_dark_parts, deck_parts = [], [], []

    def hull_profile(t_z: float):
        # t_z: 0 (stern) -> 1 (bow)
        z = -5.6 + t_z * 11.2
        if t_z < 0.12:
            beam = 1.65 * (0.78 + 0.22 * (t_z / 0.12))
        elif t_z < 0.62:
            beam = 1.65
        else:
            u = (t_z - 0.62) / 0.38
            beam = 1.65 * max(0.02, math.cos(u * math.pi * 0.485) ** 1.15)
        sheer = 1.38 + (0.62 * max(0.0, (t_z - 0.45) / 0.55) ** 1.8) + (0.12 * max(0.0, (0.2 - t_z) / 0.2))
        keel_y = -0.68 + 0.55 * max(0.0, (t_z - 0.72) / 0.28) ** 1.6
        return z, beam, sheer, keel_y

    grid_pos = []
    for si in range(stations + 1):
        t_z = si / stations
        z, beam, sheer, keel_y = hull_profile(t_z)
        row = []
        for ri in range(ring_pts):
            s = (ri / (ring_pts - 1)) * 2.0 - 1.0  # -1 (port) .. 0 (keel) .. +1 (starboard)
            abs_s = abs(s)
            x = math.copysign(beam * (abs_s ** 0.78), s)
            # Hull section curve from keel_y to sheer
            y = keel_y + (sheer - keel_y) * (abs_s ** 1.55)
            row.append((x, y, z))
        grid_pos.append(row)

    # Split faces into dark below waterline (y < 0.26) and red above waterline
    red_pos, red_uv, red_idx = [], [], []
    dark_pos, dark_uv, dark_idx = [], [], []
    for si in range(stations + 1):
        for ri in range(ring_pts):
            p = grid_pos[si][ri]
            uv = (si / stations * 3.0, ri / (ring_pts - 1))
            red_pos.append(p)
            red_uv.append(uv)
            dark_pos.append(p)
            dark_uv.append(uv)

    stride = ring_pts
    for si in range(stations):
        for ri in range(ring_pts - 1):
            i0 = si * stride + ri
            i1 = i0 + 1
            i2 = (si + 1) * stride + ri
            i3 = i2 + 1
            avg_y = 0.25 * (
                grid_pos[si][ri][1]
                + grid_pos[si][ri + 1][1]
                + grid_pos[si + 1][ri][1]
                + grid_pos[si + 1][ri + 1][1]
            )
            target_idx = dark_idx if avg_y < 0.28 else red_idx
            target_idx.extend([i0, i2, i1, i1, i2, i3])

    rp = np.array(red_pos, dtype=np.float32)
    ri_arr = np.array(red_idx, dtype=np.uint32)
    hull_red_parts.append((rp, compute_smooth_normals(rp, ri_arr), np.array(red_uv, dtype=np.float32), ri_arr))

    dp = np.array(dark_pos, dtype=np.float32)
    di_arr = np.array(dark_idx, dtype=np.uint32)
    hull_dark_parts.append((dp, compute_smooth_normals(dp, di_arr), np.array(dark_uv, dtype=np.float32), di_arr))

    # Transom stern plate & deck surface
    deck_p, deck_uv, deck_idx = [], [], []
    for si in range(stations + 1):
        p_port = grid_pos[si][0]
        p_stbd = grid_pos[si][-1]
        y_deck = p_port[1] - 0.22
        deck_p.append((p_port[0] * 0.92, y_deck, p_port[2]))
        deck_uv.append((0.0, si / stations * 4.0))
        deck_p.append((p_stbd[0] * 0.92, y_deck, p_stbd[2]))
        deck_uv.append((1.0, si / stations * 4.0))
    for si in range(stations):
        b = si * 2
        deck_idx.extend([b, b + 1, b + 2, b + 1, b + 3, b + 2])
    dp_arr = np.array(deck_p, dtype=np.float32)
    di_deck = np.array(deck_idx, dtype=np.uint32)
    deck_parts.append((dp_arr, compute_smooth_normals(dp_arr, di_deck), np.array(deck_uv, dtype=np.float32), di_deck))

    # Bulwark cap rail (white)
    white_parts = []
    for side_idx in (0, -1):
        for si in range(stations):
            p0 = grid_pos[si][side_idx]
            p1 = grid_pos[si + 1][side_idx]
            white_parts.append(make_cylinder((p0[0], p0[1], p0[2]), (p1[0], p1[1], p1[2]), 0.075, 0.075, 8, cap=False))

    # Stern transom
    hull_red_parts.append(make_box(0, 0.48, -5.58, 2.75, 1.55, 0.18))
    # Fish hold hatch coaming on aft working deck
    deck_parts.append(make_box(0, 1.32, -2.5, 1.65, 0.34, 2.1))
    white_parts.append(make_box(0, 1.52, -2.5, 1.72, 0.08, 2.18))

    # Wheelhouse (2 levels, forward of working deck)
    white_parts.append(make_box(0, 2.1, 0.6, 2.25, 1.35, 2.4))
    white_parts.append(make_box(0, 3.25, 0.85, 1.95, 1.05, 1.75))

    # Navy bridge visor & roof trim
    navy_parts = [
        make_box(0, 3.82, 0.92, 2.18, 0.14, 2.02),
        make_box(0, 2.78, 0.65, 2.4, 0.1, 2.55),
    ]

    # Tinted reflective bridge windows (front, port, starboard)
    glass_parts = [
        make_box(0, 3.32, 1.74, 1.68, 0.48, 0.06),
        make_box(-0.99, 3.32, 0.85, 0.06, 0.45, 1.1),
        make_box(0.99, 3.32, 0.85, 0.06, 0.45, 1.1),
        make_box(-1.14, 2.15, 0.65, 0.06, 0.4, 1.25),
        make_box(1.14, 2.15, 0.65, 0.06, 0.4, 1.25),
    ]

    # Funnel / exhaust stack + red band
    navy_parts.append(make_cylinder((0, 2.7, -0.85), (0, 4.35, -1.05), 0.28, 0.24, 16))
    hull_red_parts.append(make_cylinder((0, 3.65, -0.96), (0, 4.02, -1.01), 0.27, 0.26, 16))

    # Mast, radar bar, cargo derrick boom, stainless railings
    steel_parts = [
        make_cylinder((0, 3.85, 0.9), (0, 6.2, 0.75), 0.08, 0.045, 12),
        make_box(0, 5.15, 0.82, 1.25, 0.08, 0.12),  # radar scanner
        make_box(0, 4.45, 0.86, 1.1, 0.05, 0.05),   # spreader
        # Cargo derrick boom angled aft
        make_cylinder((0, 4.1, 0.65), (0, 5.4, -2.6), 0.065, 0.045, 10),
        make_cylinder((0, 6.1, 0.75), (0, 5.4, -2.6), 0.016, 0.016, 6),  # topping lift cable
        make_cylinder((0, 6.1, 0.75), (0, 2.1, 5.2), 0.015, 0.015, 6),   # forestay
    ]
    # Bow & bridge stainless guardrails
    for side in (-1, 1):
        for rz in (2.2, 3.1, 4.0, 4.8):
            x_r = side * (1.28 - (rz - 2.0) * 0.28)
            steel_parts.append(make_cylinder((x_r, 1.48, rz), (x_r, 2.02, rz), 0.024, 0.024, 6))
        steel_parts.append(make_cylinder((side * 1.22, 2.0, 2.2), (side * 0.44, 2.08, 4.8), 0.025, 0.025, 6))

    # Life buoys on wheelhouse sides
    hull_red_parts.append(make_box(-1.17, 2.15, -0.15, 0.08, 0.42, 0.42))
    hull_red_parts.append(make_box(1.17, 2.15, -0.15, 0.08, 0.42, 0.42))

    # Warm mast & deck lamps
    lamp_parts = [
        make_box(0, 5.85, 0.82, 0.14, 0.14, 0.14),
        make_box(-0.75, 3.72, 1.72, 0.18, 0.09, 0.08),
        make_box(0.75, 3.72, 1.72, 0.18, 0.09, 0.08),
    ]

    mesh_idx = gb.add_mesh(
        "FishingVessel",
        [
            (*merge_parts(hull_red_parts), mat_red),
            (*merge_parts(hull_dark_parts), mat_dark),
            (*merge_parts(white_parts), mat_white),
            (*merge_parts(deck_parts), mat_deck),
            (*merge_parts(navy_parts), mat_navy),
            (*merge_parts(glass_parts), mat_glass),
            (*merge_parts(steel_parts), mat_steel),
            (*merge_parts(lamp_parts), mat_lamp),
        ],
    )
    gb.add_node("FishingVessel", mesh_idx)
    gb.save_glb(out_path)


# ---------------------------------------------------------------------------
# 2. Realistic Harbor Dock + Digital IoT Scale (dock_scale_raw.glb)
# ---------------------------------------------------------------------------
def build_dock_scale_glb(out_path: str):
    gb = GlbBuilder()
    conc_a, conc_n = make_concrete_textures()
    conc_a_tex = gb.add_image_png(conc_a)
    conc_n_tex = gb.add_image_png(conc_n)

    mat_concrete = gb.add_material("DockConcrete", (0.78, 0.80, 0.84, 1.0), metallic=0.04, roughness=0.88, base_tex=conc_a_tex, normal_tex=conc_n_tex, normal_scale=0.9)
    mat_rubber = gb.add_material("MarineRubber", (0.07, 0.09, 0.12, 1.0), metallic=0.05, roughness=0.78)
    mat_iron = gb.add_material("CastIron", (0.14, 0.18, 0.24, 1.0), metallic=0.82, roughness=0.45)
    mat_steel = gb.add_material("BrushedSteel", (0.80, 0.84, 0.88, 1.0), metallic=0.9, roughness=0.25)
    mat_bezel = gb.add_material("ScaleHousing", (0.04, 0.08, 0.16, 1.0), metallic=0.35, roughness=0.38)
    mat_crate = gb.add_material("FishCrateBlue", (0.12, 0.28, 0.62, 1.0), metallic=0.05, roughness=0.46)
    mat_lamp = gb.add_material("PierLamp", (1.0, 0.82, 0.52, 1.0), metallic=0.1, roughness=0.15, emissive=(1.0, 0.78, 0.44))

    concrete_parts = [
        # Main concrete pier deck extending solidly off-screen to the right (+X)
        make_box(5.6, 0.88, 0.0, 13.6, 0.42, 12.0),
        # Edge safety curb along dock face
        make_box(-1.05, 1.15, 0.0, 0.28, 0.16, 11.8),
    ]
    # Deep concrete pilings extending down into seabed (-25m)
    for pz in (-4.8, -1.6, 1.6, 4.8):
        for px in (-0.85, 2.2, 5.2, 8.4, 11.4):
            concrete_parts.append(make_cylinder((px, -25.0, pz), (px, 0.72, pz), 0.26, 0.26, 14))

    # Rubber marine fenders along berth edge (-X face)
    rubber_parts = []
    for pz in (-4.5, -2.5, -0.5, 1.5, 3.5):
        rubber_parts.append(make_cylinder((-1.22, 0.42, pz), (-1.22, 1.02, pz), 0.14, 0.14, 12))

    # Cast-iron mooring bollards
    iron_parts = []
    for pz in (-3.8, 3.8):
        iron_parts.append(make_cylinder((-0.65, 1.09, pz), (-0.65, 1.52, pz), 0.13, 0.11, 14))
        iron_parts.append(make_cylinder((-0.65, 1.52, pz), (-0.65, 1.59, pz), 0.17, 0.15, 14))
        iron_parts.append(make_cylinder((-0.82, 1.38, pz), (-0.48, 1.38, pz), 0.045, 0.045, 10))

    # Harbor floodlight pole
    steel_parts = [
        make_cylinder((1.35, 1.09, -1.8), (1.35, 4.45, -1.8), 0.075, 0.055, 12),
        make_cylinder((1.35, 4.4, -1.8), (0.35, 4.65, -1.2), 0.045, 0.04, 10),
    ]
    lamp_parts = [make_box(0.28, 4.62, -1.16, 0.34, 0.1, 0.22)]

    # IoT Digital Platform Scale at local (-0.35, 1.09, 0.36) matching scaleScreenMesh in harborAndScale.ts!
    # Scale weighing platform deck
    steel_parts.extend([
        make_box(-0.35, 1.14, 0.98, 0.92, 0.09, 0.92),
        # Upright stainless load pole behind display
        make_cylinder((-0.35, 1.15, 0.42), (-0.35, 2.02, 0.30), 0.045, 0.045, 12),
    ])
    # Display indicator housing aligned directly behind scaleScreenMesh (-0.35, 2.02, 0.36, rotY=-0.35)
    bezel_parts = [
        make_box(-0.33, 2.02, 0.30, 1.24, 0.66, 0.11),
    ]
    # Rotate bezel slightly to match scaleScreenMesh orientation (-0.35 rad around Y)
    c_r, s_r = math.cos(-0.35), math.sin(-0.35)
    b_pos, b_norm, b_uv, b_idx = merge_parts(bezel_parts)
    dx = b_pos[:, 0] - (-0.35)
    dz = b_pos[:, 2] - 0.36
    b_pos[:, 0] = -0.35 + dx * c_r + dz * s_r
    b_pos[:, 2] = 0.36 - dx * s_r + dz * c_r
    nx = b_norm[:, 0].copy()
    nz = b_norm[:, 2].copy()
    b_norm[:, 0] = nx * c_r + nz * s_r
    b_norm[:, 2] = -nx * s_r + nz * c_r

    # HDPE Fish crates on scale platform & nearby dock
    crate_parts = [
        make_box(-0.35, 1.38, 0.98, 0.64, 0.36, 0.46),
        make_box(0.85, 1.28, 1.2, 0.64, 0.36, 0.46),
        make_box(0.92, 1.64, 1.22, 0.64, 0.36, 0.46),
        make_box(1.55, 1.28, 0.95, 0.64, 0.36, 0.46),
    ]

    mesh_idx = gb.add_mesh(
        "HarborDockAndScale",
        [
            (*merge_parts(concrete_parts), mat_concrete),
            (*merge_parts(rubber_parts), mat_rubber),
            (*merge_parts(iron_parts), mat_iron),
            (*merge_parts(steel_parts), mat_steel),
            (b_pos, b_norm, b_uv, b_idx, mat_bezel),
            (*merge_parts(crate_parts), mat_crate),
            (*merge_parts(lamp_parts), mat_lamp),
        ],
    )
    gb.add_node("HarborDockAndScale", mesh_idx)
    gb.save_glb(out_path)


# ---------------------------------------------------------------------------
# 3. Realistic Anatomical Pelagic Fish (fish_raw.glb)
# ---------------------------------------------------------------------------
def build_fish_glb(out_path: str):
    gb = GlbBuilder()
    skin_tex = gb.add_image_png(make_fish_skin_texture())
    mat_skin = gb.add_material(
        "PelagicFishSkin",
        (1.0, 1.0, 1.0, 1.0),
        metallic=0.62,
        roughness=0.24,
        base_tex=skin_tex,
        double_sided=True,
    )
    mat_fin = gb.add_material(
        "PelagicFin",
        (0.22, 0.32, 0.44, 1.0),
        metallic=0.25,
        roughness=0.38,
        double_sided=True,
    )

    # Loft 30 anatomical cross-sections from tail peduncle (-0.42) to snout (+0.42)
    stations = 30
    rings = 22
    pos, uv, idx = [], [], []

    for si in range(stations + 1):
        u = si / stations  # 0 (tail base) -> 1 (nose)
        x = -0.38 + u * 0.80
        # Streamlined tuna/mackerel profile
        if u < 0.72:
            t = u / 0.72
            height_r = 0.022 + 0.115 * math.sin(t * math.pi * 0.72) ** 0.75
            width_r = 0.012 + 0.068 * math.sin(t * math.pi * 0.72) ** 0.8
        else:
            t = (u - 0.72) / 0.28
            height_r = 0.022 + 0.095 * math.cos(t * math.pi * 0.495) ** 0.9
            width_r = 0.012 + 0.056 * math.cos(t * math.pi * 0.495) ** 0.95

        camber_y = 0.012 * math.sin(u * math.pi)
        for ri in range(rings + 1):
            v = ri / rings
            ang = v * 2.0 * math.pi  # 0 = top dorsal ridge
            y = camber_y + math.cos(ang) * height_r
            z = math.sin(ang) * width_r
            pos.append((x, y, z))
            uv.append((u, v))

    stride = rings + 1
    for si in range(stations):
        for ri in range(rings):
            i0 = si * stride + ri
            i1 = i0 + 1
            i2 = (si + 1) * stride + ri
            i3 = i2 + 1
            idx.extend([i0, i2, i1, i1, i2, i3])

    b_pos = np.array(pos, dtype=np.float32)
    b_uv = np.array(uv, dtype=np.float32)
    b_idx = np.array(idx, dtype=np.uint32)
    b_norm = compute_smooth_normals(b_pos, b_idx)

    # Fins (crescent forked tail, swept dorsal, paired pectorals, anal fin)
    fin_tris = [
        # Forked lunate tail fin (-0.36 .. -0.58)
        ((-0.35, 0.02, 0.0), (-0.56, 0.16, 0.0), (-0.43, 0.0, 0.0)),
        ((-0.35, -0.02, 0.0), (-0.43, 0.0, 0.0), (-0.56, -0.15, 0.0)),
        ((-0.35, 0.02, 0.0), (-0.43, 0.0, 0.0), (-0.35, -0.02, 0.0)),
        # Swept dorsal fin
        ((0.08, 0.115, 0.0), (-0.08, 0.21, 0.0), (-0.09, 0.105, 0.0)),
        # Second dorsal & anal finlets
        ((-0.14, 0.085, 0.0), (-0.23, 0.13, 0.0), (-0.24, 0.055, 0.0)),
        ((-0.13, -0.075, 0.0), (-0.23, -0.125, 0.0), (-0.24, -0.05, 0.0)),
        # Pectoral fins (port & starboard)
        ((0.15, -0.02, 0.055), (0.02, -0.06, 0.19), (0.01, -0.03, 0.062)),
        ((0.15, -0.02, -0.055), (0.01, -0.03, -0.062), (0.02, -0.06, -0.19)),
    ]
    f_pos, f_uv, f_idx = [], [], []
    for k, (p0, p1, p2) in enumerate(fin_tris):
        base = k * 3
        f_pos.extend([p0, p1, p2])
        f_uv.extend([(0, 0), (1, 0.5), (0.5, 1)])
        f_idx.extend([base, base + 1, base + 2])
    fp_arr = np.array(f_pos, dtype=np.float32)
    fi_arr = np.array(f_idx, dtype=np.uint32)
    fn_arr = compute_smooth_normals(fp_arr, fi_arr)

    mesh_idx = gb.add_mesh(
        "PelagicFish",
        [
            (b_pos, b_norm, b_uv, b_idx, mat_skin),
            (fp_arr, fn_arr, np.array(f_uv, dtype=np.float32), fi_arr, mat_fin),
        ],
    )
    gb.add_node("PelagicFish", mesh_idx)
    gb.save_glb(out_path)


if __name__ == "__main__":
    print("Generating PBR textures, HDRI, fallback image, and raw GLB models...")
    generate_sand_textures()
    generate_ocean_day_hdr()
    generate_fallback_webp()
    build_ship_glb(os.path.join(RAW_DIR, "ship_raw.glb"))
    build_dock_scale_glb(os.path.join(RAW_DIR, "dock_scale_raw.glb"))
    build_fish_glb(os.path.join(RAW_DIR, "fish_raw.glb"))
    print("Done generating raw assets.")
