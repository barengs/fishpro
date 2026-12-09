import { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import {
  PublicRoute,
  ProtectedRoute,
  BackButtonGuard,
  PortalHomeGuard,
} from "./components/auth";

// Lazy-loaded auth pages
const AuthPage = lazy(() =>
  import("./pages/auth/AuthPage").then((m) => ({ default: m.AuthPage })),
);
const LockScreenPage = lazy(() =>
  import("./pages/auth/LockScreenPage").then((m) => ({
    default: m.LockScreenPage,
  })),
);

// Lazy-loaded Staff pages
const StaffLayout = lazy(() =>
  import("./pages/staff/components/StaffSidebar").then((m) => ({
    default: m.StaffLayout,
  })),
);
const StaffDashboard = lazy(() =>
  import("./pages/staff/StaffDashboard").then((m) => ({
    default: m.StaffDashboard,
  })),
);

// Lazy-loaded RBAC-managed modules (izin akses dikontrol dinamis via RoleMenu)
const IotScalesPage = lazy(() =>
  import("./pages/rbac/scales/IotScalesPage").then((m) => ({
    default: m.IotScalesPage,
  })),
);
const ShipsPage = lazy(() =>
  import("./pages/rbac/ships/ShipsPage").then((m) => ({ default: m.ShipsPage })),
);
const OwnersManagementPage = lazy(() =>
  import("./pages/rbac/owners/OwnersManagementPage").then((m) => ({
    default: m.OwnersManagementPage,
  })),
);
const CaptainsManagementPage = lazy(() =>
  import("./pages/rbac/captains/CaptainsManagementPage").then((m) => ({
    default: m.CaptainsManagementPage,
  })),
);
const CatchesPage = lazy(() =>
  import("./pages/rbac/catches/CatchesPage").then((m) => ({
    default: m.CatchesPage,
  })),
);
const SpeciesPage = lazy(() =>
  import("./pages/rbac/species/SpeciesPage").then((m) => ({
    default: m.SpeciesPage,
  })),
);
const AreasPage = lazy(() =>
  import("./pages/rbac/areas/AreasPage").then((m) => ({ default: m.AreasPage })),
);

// Lazy-loaded Admin pages (tata kelola eksklusif Super Admin)
const AdminLayout = lazy(() =>
  import("./pages/admin/components/AdminSidebar").then((m) => ({
    default: m.AdminLayout,
  })),
);
const AdminDashboard = lazy(() =>
  import("./pages/admin/AdminDashboard").then((m) => ({
    default: m.AdminDashboard,
  })),
);
const UsersPage = lazy(() =>
  import("./pages/admin/UsersPage").then((m) => ({ default: m.UsersPage })),
);
const QuotaPnbpPage = lazy(() =>
  import("./pages/admin/QuotaPnbpPage").then((m) => ({
    default: m.QuotaPnbpPage,
  })),
);
const BlockchainPage = lazy(() =>
  import("./pages/admin/BlockchainPage").then((m) => ({
    default: m.BlockchainPage,
  })),
);
const RolesMenusPage = lazy(() =>
  import("./pages/admin/RolesMenusPage").then((m) => ({
    default: m.RolesMenusPage,
  })),
);
const IotDevicesPage = lazy(() =>
  import("./pages/admin/IotDevicesPage").then((m) => ({
    default: m.IotDevicesPage,
  })),
);

// Lazy-loaded Regulator pages
const RegulatorLayout = lazy(() =>
  import("./pages/regulator/components/RegulatorSidebar").then((m) => ({
    default: m.RegulatorLayout,
  })),
);
const RegulatorDashboard = lazy(() =>
  import("./pages/regulator/RegulatorDashboard").then((m) => ({
    default: m.RegulatorDashboard,
  })),
);
const QuotaAuditPage = lazy(() =>
  import("./pages/regulator/QuotaAuditPage").then((m) => ({
    default: m.QuotaAuditPage,
  })),
);
const PredictQuotaPage = lazy(() =>
  import("./pages/regulator/PredictQuotaPage").then((m) => ({
    default: m.PredictQuotaPage,
  })),
);
const VerifyBlockchainPage = lazy(() =>
  import("./pages/regulator/VerifyBlockchainPage").then((m) => ({
    default: m.VerifyBlockchainPage,
  })),
);

// Lazy-loaded Owner pages
const OwnerLayout = lazy(() =>
  import("./pages/owner/components/OwnerSidebar").then((m) => ({
    default: m.OwnerLayout,
  })),
);
const OwnerDashboard = lazy(() =>
  import("./pages/owner/OwnerDashboard").then((m) => ({
    default: m.OwnerDashboard,
  })),
);
const FleetPage = lazy(() =>
  import("./pages/owner/FleetPage").then((m) => ({ default: m.FleetPage })),
);
const CaptainsPage = lazy(() =>
  import("./pages/owner/CaptainsPage").then((m) => ({
    default: m.CaptainsPage,
  })),
);
const OwnerCatchesPage = lazy(() =>
  import("./pages/owner/OwnerCatchesPage").then((m) => ({
    default: m.OwnerCatchesPage,
  })),
);

// Lazy-loaded Captain pages
const CaptainLayout = lazy(() =>
  import("./pages/captain/components/CaptainSidebar").then((m) => ({
    default: m.CaptainLayout,
  })),
);
const CaptainDashboard = lazy(() =>
  import("./pages/captain/CaptainDashboard").then((m) => ({
    default: m.CaptainDashboard,
  })),
);
const MyCatchesPage = lazy(() =>
  import("./pages/captain/MyCatchesPage").then((m) => ({
    default: m.MyCatchesPage,
  })),
);
const MyShipPage = lazy(() =>
  import("./pages/captain/MyShipPage").then((m) => ({
    default: m.MyShipPage,
  })),
);
const ProfilePage = lazy(() =>
  import("./pages/common/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
);
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

export function AppShellRoutes() {
  return (
    <>
      <BackButtonGuard />
      <Routes>
        {/* Root redirect */}
        <Route
          path="/"
          element={
            <PublicRoute>
              <Navigate to="/onboard" replace />
            </PublicRoute>
          }
        />

        {/* Standalone auth pages */}
        <Route path="/lock-screen" element={<LockScreenPage />} />
        <Route
          element={
            <PublicRoute>
              <AuthPage />
            </PublicRoute>
          }
        >
          <Route path="/login" element={null} />
          <Route path="/register" element={null} />
          <Route path="/reset-password" element={null} />
        </Route>

        {/* Protected: Staff (Staf Lapangan Operasional) */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
              <StaffLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <PortalHomeGuard
                portalHome="/staff"
                fallbackRoutes={[
                  "/staff/scales",
                  "/staff/catches",
                  "/staff/ships",
                  "/staff/owners",
                  "/staff/captains",
                  "/staff/species",
                  "/staff/areas",
                ]}
              >
                <StaffDashboard />
              </PortalHomeGuard>
            }
          />
          <Route
            path="scales"
            element={
              <ProtectedRoute requireMenuPermission>
                <IotScalesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="catches"
            element={
              <ProtectedRoute requireMenuPermission>
                <CatchesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="ships"
            element={
              <ProtectedRoute requireMenuPermission>
                <ShipsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="owners"
            element={
              <ProtectedRoute requireMenuPermission>
                <OwnersManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="captains"
            element={
              <ProtectedRoute requireMenuPermission>
                <CaptainsManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="species"
            element={
              <ProtectedRoute requireMenuPermission>
                <SpeciesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="areas"
            element={
              <ProtectedRoute requireMenuPermission>
                <AreasPage />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Protected: Super Admin (Tata Kelola Sistem) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <ProtectedRoute requireMenuPermission>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="scales"
            element={
              <ProtectedRoute requireMenuPermission>
                <IotScalesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="ships"
            element={
              <ProtectedRoute requireMenuPermission>
                <ShipsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="users"
            element={
              <ProtectedRoute allowedRoles={["superadmin"]}>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="owners"
            element={
              <ProtectedRoute requireMenuPermission>
                <OwnersManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="captains"
            element={
              <ProtectedRoute requireMenuPermission>
                <CaptainsManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="catches"
            element={
              <ProtectedRoute requireMenuPermission>
                <CatchesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="species"
            element={
              <ProtectedRoute requireMenuPermission>
                <SpeciesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="areas"
            element={
              <ProtectedRoute requireMenuPermission>
                <AreasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="quota"
            element={
              <ProtectedRoute allowedRoles={["superadmin"]}>
                <QuotaPnbpPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="blockchain"
            element={
              <ProtectedRoute allowedRoles={["superadmin"]}>
                <BlockchainPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="iot-devices"
            element={
              <ProtectedRoute allowedRoles={["superadmin"]}>
                <IotDevicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="roles"
            element={
              <ProtectedRoute allowedRoles={["superadmin"]}>
                <RolesMenusPage />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Protected: Regulator */}
        <Route
          path="/regulator"
          element={
            <ProtectedRoute allowedRoles={["regulator", "admin", "superadmin"]}>
              <RegulatorLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <PortalHomeGuard
                portalHome="/regulator"
                fallbackRoutes={[
                  "/regulator/audit",
                  "/regulator/predict-quota",
                  "/regulator/scales",
                  "/regulator/verify",
                ]}
              >
                <RegulatorDashboard />
              </PortalHomeGuard>
            }
          />
          <Route
            path="audit"
            element={
              <ProtectedRoute requireMenuPermission>
                <QuotaAuditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="predict-quota"
            element={
              <ProtectedRoute requireMenuPermission>
                <PredictQuotaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="scales"
            element={
              <ProtectedRoute requireMenuPermission>
                <IotScalesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="manual-quota"
            element={<Navigate to="/regulator/audit" replace />}
          />
          <Route
            path="verify"
            element={
              <ProtectedRoute requireMenuPermission>
                <VerifyBlockchainPage />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Protected: Owner */}
        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={["owner", "admin", "superadmin"]}>
              <OwnerLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <PortalHomeGuard
                portalHome="/owner"
                fallbackRoutes={[
                  "/owner/fleet",
                  "/owner/captains",
                  "/owner/catches",
                ]}
              >
                <OwnerDashboard />
              </PortalHomeGuard>
            }
          />
          <Route
            path="fleet"
            element={
              <ProtectedRoute requireMenuPermission>
                <FleetPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="captains"
            element={
              <ProtectedRoute requireMenuPermission>
                <CaptainsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="catches"
            element={
              <ProtectedRoute requireMenuPermission>
                <OwnerCatchesPage />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Protected: Captain */}
        <Route
          path="/captain"
          element={
            <ProtectedRoute allowedRoles={["captain", "admin", "superadmin"]}>
              <CaptainLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <PortalHomeGuard
                portalHome="/captain"
                fallbackRoutes={["/captain/catches", "/captain/ship"]}
              >
                <CaptainDashboard />
              </PortalHomeGuard>
            }
          />
          <Route
            path="catches"
            element={
              <ProtectedRoute requireMenuPermission>
                <MyCatchesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="ship"
            element={
              <ProtectedRoute requireMenuPermission>
                <MyShipPage />
              </ProtectedRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
