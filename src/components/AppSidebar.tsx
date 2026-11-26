import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard, FileText, Plus, Bell, LogOut, ChevronLeft, ChevronRight,
  Shield, FolderKanban, UserCog, MessagesSquare, Mic, ClipboardList, Upload
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { useAlerts } from "@/hooks/useAlerts";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePlatformAdmin } from "@/hooks/usePlatformAdmin";
import { ProcuremMark, ProcuremLockup } from "@/components/ProcuremMark";
import { NotificationBell } from "@/components/NotificationBell";
import { TENANTS } from "@/config/tenants";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";


interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  description: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    label: "GESTIÓN",
    items: [
      { to: "/", icon: LayoutDashboard, label: "Panel de Control", description: "Resumen de la obra: procesos activos por proyecto, avance de etapas y alertas pendientes." },
      { to: "/alerts", icon: Bell, label: "Alertas", description: "Avisos de etapas atrasadas o estancadas, compromisos vencidos y contingencias abiertas." },
      { to: "/commitments", icon: MessagesSquare, label: "Compromisos", description: "Acuerdos de las reuniones, con responsable y fecha, vinculados a su proceso y etapa." },
      { to: "/minuta", icon: Mic, label: "Minuta Activa", description: "Registra una reunión por dictado o transcripción; la IA extrae los compromisos." },
    ],
  },
  {
    label: "PROCESOS",
    items: [
      { to: "/procesos", icon: FileText, label: "Procesos", description: "Todos los procesos en una lista, con filtros por estado, avance, vencimiento, organismo y proyecto." },
      { to: "/procesos/new", icon: Plus, label: "Crear Proceso", description: "Crea un proceso nuevo indicando su tipo, proyecto y responsable." },
      { to: "/projects", icon: FolderKanban, label: "Proyectos", description: "Cada obra con su cadena de procesos, su perfil y sus requisitos y documentos." },
    ],
  },
  {
    label: "MÓDULOS",
    items: [
    ],
  },
];

const baseBottomItems: NavItem[] = [
  { to: "/profile", icon: UserCog, label: "Mi perfil", description: "Tus datos, tu cargo y tus preferencias de notificación." },
];

export default function AppSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [collapsed, setCollapsed] = useState(false);

  // Colapso automático en viewports ≤768px
  useEffect(() => {
    setCollapsed(isMobile);
  }, [isMobile]);


  // Conteo de alertas no resueltas vía hook (RLS filtra por tenant)
  const { data: alerts = [] } = useAlerts();
  const unresolvedAlerts = alerts.filter((a) => !a.resolved);
  const criticalCount = unresolvedAlerts.filter((a) => a.severity === "critical" || a.severity === "high").length;
  const totalAlerts = unresolvedAlerts.length;

  // "Plantilla Permisos DOM" es material de referencia para gestores y administradores,
  // visible solo para el tenant Espacio Luz
  const canManage = user?.role === "admin" || user?.role === "gestor";
  const showDomTemplate = canManage && user?.tenantSlug === "espacioluz";
  const { data: isPlatformAdmin = false } = usePlatformAdmin();
  const sections: NavSection[] = navSections.map((s) =>
    s.label === "MÓDULOS" && showDomTemplate
      ? { ...s, items: [...s.items, { to: "/plantilla-dom", icon: ClipboardList, label: "Plantilla Permisos DOM", description: "Referencia del flujo de permisos DOM: actividades por etapa y reglas de negocio." }] }
      : s,
  ).filter((s) => s.items.length > 0);

  const bottomItems: NavItem[] = [
    ...baseBottomItems,
    ...(user?.role === "admin" ? [{ to: "/admin", icon: Shield, label: "Administración", description: "Usuarios, roles, cargos y configuración de la organización." }] : []),
    ...(isPlatformAdmin ? [{ to: "/catalogo-legal", icon: Upload, label: "Centro de carga", description: "Importa el catálogo legal, exigencias municipales y requisitos desde CSV o Excel." }] : []),
  ];

  // Prefijo del tenant: los usuarios de un tenant distinto de "default" navegan bajo /t/<slug>
  const tenantPrefix = user && user.tenantSlug !== "default" ? `/t/${user.tenantSlug}` : "";
  const hrefFor = (to: string) => (to === "/" ? tenantPrefix || "/" : `${tenantPrefix}${to}`);
  const homeHref = tenantPrefix || "/";
  const tenantConfig = user ? TENANTS[user.tenantSlug] : undefined;
  const tenantLogo = tenantConfig?.logo;

  const renderItem = (item: NavItem) => {
    const to = hrefFor(item.to);
    const isActive = location.pathname === to || (item.to !== "/" && location.pathname.startsWith(to));
    const isAlerts = item.to === "/alerts";
    const badgeCount = isAlerts ? totalAlerts : 0;
    const badgeIsCritical = isAlerts && criticalCount > 0;
    const link = (
      <Link
        key={item.to}
        to={to}
        className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
          isActive
            ? "bg-gradient-to-r from-sidebar-accent to-sidebar-accent/40 text-sidebar-foreground font-semibold shadow-md shadow-sidebar-primary/20"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground hover:translate-x-0.5"
        }`}
      >
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-1 rounded-r-full bg-sidebar-primary shadow-[0_0_10px_hsl(var(--sidebar-primary))]" />
        )}
        <span className="relative">
          <item.icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? "text-sidebar-primary" : "text-sidebar-foreground/70 group-hover:text-sidebar-primary"}`} />
          {badgeCount > 0 && collapsed && (
            <span
              aria-label={`${badgeCount} alertas pendientes`}
              className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white ${badgeIsCritical ? "bg-danger animate-pulse-slow" : "bg-warning"}`}
            >
              {badgeCount > 9 ? "9+" : badgeCount}
            </span>
          )}
        </span>
        {!collapsed && <span className="truncate flex-1">{item.label}</span>}
        {!collapsed && badgeCount > 0 && (
          <span
            aria-label={`${badgeCount} alertas pendientes`}
            className={`ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center text-white ${badgeIsCritical ? "bg-danger animate-pulse-slow" : "bg-warning"}`}
          >
            {badgeCount}
          </span>
        )}
      </Link>
    );

    // Sin tooltip en móvil: la barra ya se muestra colapsada y sin espacio lateral
    if (isMobile) return link;

    return (
      <Tooltip key={item.to} delayDuration={300}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent
          side="right"
          sideOffset={12}
          className="max-w-[260px] text-left leading-snug"
        >
          {collapsed ? (
            <>
              <span className="block font-semibold">{item.label}</span>
              <span className="block text-popover-foreground">{item.description}</span>
            </>
          ) : (
            <span className="block">{item.description}</span>
          )}
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside
      className={`relative flex flex-col text-sidebar-foreground h-screen sticky top-0 transition-all duration-300 ${collapsed ? "w-16" : "w-64"}`}
      style={{ background: "var(--sidebar-gradient)" }}
    >
      {/* Decorative glow orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-16 w-56 h-56 rounded-full bg-sidebar-primary/20 blur-3xl" />
        <div className="absolute top-1/3 -right-20 w-64 h-64 rounded-full bg-sidebar-accent/30 blur-3xl" />
        <div className="absolute bottom-0 -left-10 w-48 h-48 rounded-full bg-sidebar-primary/10 blur-3xl" />
      </div>

      {/* Header */}
      <div className={`relative flex items-center px-3 h-16 border-b border-sidebar-border/60 shrink-0 backdrop-blur-sm ${collapsed ? "flex-col justify-center gap-0.5" : "justify-between gap-2"}`}>
        {collapsed ? (
          <Link to={homeHref} aria-label="Ir al panel de control" className="flex items-center justify-center">
            <ProcuremMark className="h-[24px] w-[24px]" />
          </Link>
        ) : (
          <Link to={homeHref} aria-label="Ir al panel de control" className="block">
            <ProcuremLockup className="text-[20px]" />
          </Link>
        )}
        <NotificationBell collapsed={collapsed} />
      </div>

      {/* Logotipo del tenant */}
      {tenantLogo && (
        <div className={`relative shrink-0 border-b border-sidebar-border/60 flex items-center justify-center ${collapsed ? "px-1.5 py-2" : "px-3 py-3"}`}>
          <div className={`rounded-lg bg-white/95 flex items-center justify-center ${collapsed ? "px-1.5 py-1.5" : "px-3 py-2"}`}>
            <img
              src={tenantLogo}
              alt={tenantConfig?.logoAlt ?? "Logotipo del cliente"}
              className={`w-auto object-contain ${collapsed ? "h-4" : "h-7"}`}
            />
          </div>
        </div>
      )}



      {/* Nav */}
      <nav className="relative flex-1 min-h-0 overflow-y-auto py-4 px-2 flex flex-col">
        <div className="space-y-4 flex-1">
          {sections.map((section) => (
            <div key={section.label}>
              {!collapsed && section.label && (
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-sidebar-foreground/40 px-3 mb-1">
                  {section.label}
                </p>
              )}
              {collapsed && section.label && (
                <div className="mx-auto w-6 border-t border-sidebar-border/30 my-2" />
              )}
              <div className="space-y-1">{section.items.map(renderItem)}</div>
            </div>
          ))}
        </div>

        {/* Items de fondo */}
        <div className="mt-auto pt-2 space-y-1">{bottomItems.map(renderItem)}</div>
      </nav>

      {/* User */}
      <div className="relative mt-auto shrink-0 border-t border-sidebar-border/60 p-3 backdrop-blur-sm">
        {!collapsed && user && (
          <div className="mb-2 px-2 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sidebar-primary to-sidebar-accent flex items-center justify-center text-xs font-bold text-sidebar-primary-foreground shadow-md">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{user.name}</p>
              <p className="text-[11px] uppercase tracking-wider font-bold text-cyan-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{user.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-white/5 hover:bg-sidebar-accent text-white hover:text-white w-full transition-colors drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
          title="Cerrar sesión"
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 z-10 bg-gradient-to-br from-sidebar-primary to-sidebar-accent rounded-full p-1.5 hover:scale-110 transition-transform shadow-lg shadow-sidebar-primary/40"
      >
        {collapsed ? <ChevronRight className="w-3 h-3 text-sidebar-primary-foreground" /> : <ChevronLeft className="w-3 h-3 text-sidebar-primary-foreground" />}
      </button>
    </aside>
  );
}
