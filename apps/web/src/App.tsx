import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { RequireAdmin, RequireLinked, RequireSetup, RequireUser } from "@/components/auth/route-guards";
import { Toaster } from "@/components/ui/sonner";
import { queryClient } from "@/lib/query-client";
import { AppLayout } from "./components/layout/app-layout";
import { AdminPage } from "./pages/admin-page";
import { LinkPage } from "./pages/link-page";
import { MapPage } from "./pages/map-page";
import { ProfilePage } from "./pages/profile-page";
import { RegisterPage } from "./pages/register-page";
import { RankingPage } from "./pages/ranking-page";

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route
                            index
                            element={
                                <RequireLinked>
                                    <MapPage />
                                </RequireLinked>
                            }
                        />
                        <Route path="register" element={<RegisterPage />} />
                        <Route
                            path="profile"
                            element={
                                <RequireUser>
                                    <ProfilePage />
                                </RequireUser>
                            }
                        />
                        <Route
                            path="link"
                            element={
                                <RequireSetup>
                                    <LinkPage />
                                </RequireSetup>
                            }
                        />
                        <Route
                            path="admin"
                            element={
                                <RequireAdmin>
                                    <AdminPage />
                                </RequireAdmin>
                            }
                        />

                        <Route
                            path="ranking"
                            element={
                                <RequireLinked>
                                    <RankingPage />
                                </RequireLinked>
                            }
                        />
                    </Route>
                </Routes>
            </BrowserRouter>
            <Toaster />
        </QueryClientProvider>
    );
}
