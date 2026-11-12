import { Link, Navigate, Route, Routes } from "react-router-dom";
import { Compass } from "lucide-react";
import { I18nProvider, useI18n } from "./lib/i18n";
import { AppProvider } from "./lib/store";
import Shell from "./components/Shell";
import { Button, EmptyState, PageBody, PageHeader } from "./components/ui";
import Executive from "./pages/Executive";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Approvals from "./pages/Approvals";
import Risks from "./pages/Risks";
import Calendar from "./pages/Calendar";
import Messenger from "./pages/Messenger";
import Reports from "./pages/Reports";
import CanvasList from "./pages/Canvas";
import CanvasBoard from "./pages/CanvasBoard";
import Profile from "./pages/Profile";

function NotFound() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow="404" title={t("common.notFound")} />
      <PageBody>
        <EmptyState
          icon={Compass}
          title={t("common.notFound")}
          hint={t("app.tagline")}
          action={
            <Link to="/executive">
              <Button variant="primary">{t("nav.executive")}</Button>
            </Link>
          }
        />
      </PageBody>
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppProvider>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Navigate to="/executive" replace />} />
            <Route path="/executive" element={<Executive />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/risks" element={<Risks />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/messenger" element={<Messenger />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/canvas" element={<CanvasList />} />
            <Route path="/canvas/:id" element={<CanvasBoard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AppProvider>
    </I18nProvider>
  );
}
