import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CreditCard,
  ClipboardCheck,
  Leaf,
  Plus,
  Settings as SettingsIcon,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CURRENCIES } from '../../lib/categories';
import {
  checkLocalNotificationPermission,
  requestLocalNotificationPermission,
} from '../../lib/notifications';
import { todayISO } from '../../lib/utils';
import { Button, IconButton } from '../ui/primitives';
import { ConfirmDialog, Modal } from '../ui/Modal';

const NAV_ITEMS = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/finanzas', label: 'Finanzas', icon: Wallet },
  { to: '/tarjetas', label: 'Tarjetas', icon: CreditCard },
  { to: '/tareas', label: 'Tareas', icon: ClipboardCheck },
  { to: '/habitos', label: 'Hábitos', icon: Leaf },
];

function Brand() {
  return (
    <NavLink to="/" className="brand" aria-label="Sísifo, ir al panel">
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26">
          <path
            d="M8 17.5l5 5L24 9.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="brand__text">
        <strong>Sísifo</strong>
        <small>tu vida en orden</small>
      </span>
    </NavLink>
  );
}

function useBadges() {
  const { state } = useApp();
  const today = todayISO();
  return {
    pendingHabits: state.habits.filter((habit) => !habit.log[today]).length,
  };
}

function Sidebar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { state } = useApp();
  const badges = useBadges();
  const initial = state.settings.name.trim().charAt(0).toUpperCase() || 'M';

  return (
    <aside className="sidebar">
      <Brand />
      <nav className="nav" aria-label="Secciones principales">
        <p className="nav__group-label">Tu espacio</p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badge =
            item.to === '/habitos'
              ? badges.pendingHabits
              : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav__item${isActive ? ' is-active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{item.label}</span>
              {badge > 0 ? <span className="nav__badge">{badge}</span> : null}
            </NavLink>
          );
        })}
      </nav>
      <div className="sidebar__foot">
        <div className="sidebar__quote">
          <p>“Pequeños pasos, repetidos, se vuelven destino.”</p>
        </div>
        <button type="button" className="user-chip" onClick={onOpenSettings}>
          <span className="avatar">{initial}</span>
          <span className="user-chip__text">
            <strong>{state.settings.name || 'Tú'}</strong>
            <small>Ajustes y datos</small>
          </span>
          <SettingsIcon size={16} />
        </button>
      </div>
    </aside>
  );
}

function MobileNav() {
  const badges = useBadges();
  return (
    <nav className="mobile-nav" aria-label="Navegación principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const badge =
          item.to === '/habitos'
            ? badges.pendingHabits
              : 0;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `mobile-nav__item${isActive ? ' is-active' : ''}`}
          >
            <span className="mobile-nav__icon">
              <Icon size={20} strokeWidth={1.9} />
              {badge > 0 ? <i className="mobile-nav__dot" /> : null}
            </span>
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, updateSettings, resetData } = useApp();
  const [name, setName] = useState(state.settings.name);
  const [currency, setCurrency] = useState(state.settings.currency);
  const [notificationPermission, setNotificationPermission] = useState('unknown');
  const [confirm, setConfirm] = useState<'empty' | 'demo' | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(state.settings.name);
    setCurrency(state.settings.currency);
    void checkLocalNotificationPermission().then(setNotificationPermission);
  }, [open, state.settings.name, state.settings.currency, state.settings.notificationsEnabled]);

  const toggleNotifications = async () => {
    if (state.settings.notificationsEnabled) {
      updateSettings({ notificationsEnabled: false });
      return;
    }
    const permission = await requestLocalNotificationPermission();
    setNotificationPermission(permission);
    updateSettings({ notificationsEnabled: permission === 'granted' });
  };

  const handleSave = () => {
    updateSettings({ name: name.trim() || 'Tú', currency });
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        eyebrow="Tu cuenta"
        title="Ajustes"
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>Guardar cambios</Button>
          </>
        }
      >
        <div className="form-grid">
          <label className="field">
            <span className="field__label">¿Cómo te llamas?</span>
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Tu nombre"
              maxLength={40}
            />
          </label>
          <label className="field">
            <span className="field__label">Moneda</span>
            <select
              className="input"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="settings-note">
          <strong>Tus datos viven en este navegador.</strong>
          <p>
            Sísifo no pide cuenta ni envía tu información a ningún servidor. Si cambias de
            dispositivo o borras los datos del navegador, la información se pierde.
          </p>
        </div>

        <div className="settings-note">
          <strong>Avisos en tu teléfono</strong>
          <p>
            Recibe recordatorios locales de pagos, hábitos y rutinas. Esta función está disponible
            en la APK Android; en la versión web no se pueden mostrar avisos nativos.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void toggleNotifications()}
          >
            {state.settings.notificationsEnabled ? 'Desactivar avisos' : 'Activar avisos'}
          </Button>
          {notificationPermission === 'denied' ? (
            <p>Android bloqueó el permiso. Actívalo desde los ajustes del teléfono para recibir avisos.</p>
          ) : null}
        </div>

        <div className="settings-actions">
          <Button variant="secondary" size="sm" onClick={() => setConfirm('demo')}>
            Cargar datos de ejemplo
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirm('empty')}>
            Vaciar todo
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirm === 'demo'}
        onClose={() => setConfirm(null)}
        title="Reemplazar con el ejemplo"
        text="Se borrarán tus datos actuales y se cargará de nuevo el contenido de demostración. Esta acción no se puede deshacer."
        confirmLabel="Cargar ejemplo"
        onConfirm={() => {
          resetData('demo');
          setName('Milthon');
        }}
      />
      <ConfirmDialog
        open={confirm === 'empty'}
        onClose={() => setConfirm(null)}
        title="Vaciar toda la información"
        text="Se eliminarán tus movimientos, hábitos y rutinas de este navegador. Podrás empezar de cero."
        confirmLabel="Vaciar datos"
        onConfirm={() => resetData('empty')}
      />
    </>
  );
}

const QUICK_ACTIONS = [
  { to: '/finanzas', label: 'Movimiento', text: 'Ingreso o gasto', icon: Wallet, tone: 'terra' },
  { to: '/habitos', label: 'Hábito', text: 'Algo que repetir', icon: Leaf, tone: 'sage' },
];

function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Modal open={open} onClose={onClose} title="¿Qué quieres sumar?" eyebrow="Acción rápida" size="sm">
      <div className="quick-grid">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.to}
              type="button"
              className={`quick quick--${action.tone}`}
              onClick={() => {
                onClose();
                navigate(`${action.to}?nuevo=1`);
              }}
            >
              <span className="quick__icon">
                <Icon size={20} />
              </span>
              <strong>{action.label}</strong>
              <small>{action.text}</small>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <header className="topbar">
      <Brand />
      <IconButton label="Ajustes" onClick={onOpenSettings}>
        <SettingsIcon size={18} />
      </IconButton>
    </header>
  );
}

export function AppShell() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const swipeStartX = useRef<number | null>(null);

  const handleSwipeStart = (event: TouchEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (target.closest('input, textarea, select, button, a, [data-swipe-ignore]')) {
      swipeStartX.current = null;
      return;
    }
    swipeStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleSwipeEnd = (event: TouchEvent<HTMLElement>) => {
    if (swipeStartX.current === null) return;
    const distance = event.changedTouches[0]?.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(distance) < 70) return;
    const currentIndex = NAV_ITEMS.findIndex((item) => item.to === pathname);
    if (currentIndex < 0) return;
    const nextIndex = distance < 0 ? currentIndex + 1 : currentIndex - 1;
    const next = NAV_ITEMS[nextIndex];
    if (next) navigate(next.to);
  };

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Panel',
      '/finanzas': 'Finanzas',
      '/tarjetas': 'Tarjetas',
      '/tareas': 'Tareas escolares',
      '/habitos': 'Hábitos',
      '/rutinas': 'Hábitos',
    };
    document.title = `${titles[pathname] ?? 'Panel'} · Sísifo`;
  }, [pathname]);

  useEffect(() => {
    const openSettings = () => setSettingsOpen(true);
    window.addEventListener('miplan:open-settings', openSettings);
    return () => window.removeEventListener('miplan:open-settings', openSettings);
  }, []);

  return (
    <div className="shell">
      <Sidebar onOpenSettings={() => setSettingsOpen(true)} />
      <div className="main">
        <TopBar onOpenSettings={() => setSettingsOpen(true)} />
        <main className="main__inner" onTouchStart={handleSwipeStart} onTouchEnd={handleSwipeEnd}>
          <Outlet />
        </main>
        <button
          type="button"
          className="fab"
          onClick={() => setQuickOpen(true)}
          aria-label="Agregar algo nuevo"
          title="Agregar algo nuevo"
        >
          <Plus size={22} />
        </button>
        <MobileNav />
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <QuickAdd open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-head__text">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle ? <p className="page-head__sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </header>
  );
}
