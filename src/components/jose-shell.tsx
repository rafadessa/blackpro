import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import {
  Bell,
  Sun,
  Moon,
  MessageCircle,
  Users,
  Trophy,
  Wallet,
  Grid2X2,
  LayoutDashboard,
  ArrowUpRight,
  Radio,
  Settings2,
  LogOut,
  ChevronRight,
  Zap,
  X,
  BookOpen,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { JoseMark } from './jose-brand';
import { JoseAccountSummary } from './jose-account-summary';
import { useJose } from './jose-provider';

export function JoseShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { user, account, demo, conversations, logout } = useJose();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [more, setMore] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [light, setLight] = useState(true);

  const isNotifiqueOnly = Boolean(
    user?.gestor_provider === 'notifique' && !user?.has_sigma_token && !user?.has_natv_key
  );
  const workspaceLetter = isNotifiqueOnly ? 'N' : 'S';
  const workspaceLabel = isNotifiqueOnly ? 'Workspace Notifique' : 'Workspace Sigma';
  const accessLabel = isNotifiqueOnly ? 'Acesso pelo Notifique' : 'Acesso pelo Sigma';

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    logout();
    setMore(false);
    await navigate({ to: '/auth', replace: true });
  }

  const navigation = [
    { to: '/' as const, label: 'Visão geral', icon: LayoutDashboard },
    { to: '/conversas' as const, label: 'Conversas', icon: MessageCircle },
    { to: '/clientes' as const, label: 'Clientes', icon: Users },
    { to: '/ranking' as const, label: 'Ranking', icon: Trophy },
    { to: '/carteira' as const, label: 'Carteira', icon: Wallet },
  ];

  const bottom = navigation.slice(1);

  const operacaoItems = [
    { name: 'Início', to: '/' as const, icon: LayoutDashboard },
    { name: 'Ativações', to: '/operacao/$section' as const, icon: Zap, section: 'ativacoes' },
    { name: 'Leads', to: '/operacao/$section' as const, icon: Users, section: 'leads' },
    { name: 'Revendedores', to: '/operacao/$section' as const, icon: Users, section: 'revendedores' },
    { name: 'Follow-Up', to: '/operacao/$section' as const, icon: MessageCircle, section: 'follow-up' },
    { name: 'Ads', to: '/operacao/$section' as const, icon: Zap, section: 'ads' },
    { name: 'Tutorial', to: '/operacao/$section' as const, icon: BookOpen, section: 'tutorial' },
  ];

  const contaItems = [
    { name: 'Canais', to: '/canais' as const, icon: Radio },
    { name: 'Gestor', to: '/gestor' as const, icon: Settings2 },
    { name: 'Apps & Logos', to: '/apps' as const, icon: Grid2X2 },
    { name: 'Personalizações', to: '/operacao/$section' as const, icon: SlidersHorizontal, section: 'personalizacoes' },
    { name: 'Novidades', to: '/operacao/$section' as const, icon: Zap, section: 'novidades' },
    { name: 'Gestor Sérgio', to: '/operacao/$section' as const, icon: Users, section: 'gestor-jose' },
  ];

  return (
    <div className={`jose-app ${light ? 'light-theme' : ''}`}>
      <aside className="sidebar">
        <Link to="/" className="brand">
          <JoseMark />
          <span>
            Sér<span className="gradient-text">gio</span>
            <sup>AI</sup>
          </span>
        </Link>

        <div className="workspace">
          <div className="workspace-icon">{workspaceLetter}</div>
          <div>
            <strong>Minha revenda</strong>
            <span>{workspaceLabel}</span>
          </div>
          <ChevronRight size={15} />
        </div>

        <p className="nav-caption">PRINCIPAL</p>
        <nav>
          {navigation.map(({ to, label, icon: Icon }) => (
            <Button variant="nav" asChild key={to}>
              <Link to={to} className={pathname === to ? 'selected' : ''}>
                <Icon size={19} />
                {label}
                {label === 'Conversas' && (
                  <span className="nav-count">{conversations.length}</span>
                )}
              </Link>
            </Button>
          ))}
        </nav>

        <p className="nav-caption">GERENCIAMENTO</p>
        <nav>
          <Button variant="nav" asChild>
            <Link to="/operacao/$section" params={{ section: 'ativacoes' }}>
              <Zap />
              Ativações
            </Link>
          </Button>
          <Button variant="nav" asChild>
            <Link to="/canais">
              <Radio />
              Canais
              <span className="connection-dot" />
            </Link>
          </Button>
          <Button variant="nav" asChild>
            <Link to="/gestor">
              <Settings2 />
              Gestor
            </Link>
          </Button>
          <Button variant="nav" asChild>
            <Link to="/operacao/$section" params={{ section: 'gestor-jose' }}>
              <Users />
              Gestor Sérgio
            </Link>
          </Button>
          <Button variant="nav" asChild>
            <Link to="/operacao/$section" params={{ section: 'tutorial' }}>
              <BookOpen />
              Tutorial
            </Link>
          </Button>
          <Button variant="nav" onClick={() => setMore(true)}>
            <Grid2X2 />
            Mais opções
          </Button>
        </nav>

        <div className="sidebar-footer">
          <span className="status-pill">
            <span /> Sérgio está por aqui
          </span>
          <p>Seu próximo nível começa agora.</p>
          <Button variant="outline" asChild>
            <Link to="/canais">
              Gerenciar conexões
              <ArrowUpRight />
            </Link>
          </Button>
          <div className="account">
            <span className="avatar account-avatar">
              {account?.name.slice(0, 2).toUpperCase() ?? 'S'}
            </span>
            <div>
              <strong>{account?.name ?? 'Minha conta'}</strong>
              <span>{accessLabel}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <Link to="/" className="brand mobile-brand">
            <JoseMark small />
            <span>
              Sér<span className="gradient-text">gio</span>
              <sup>AI</sup>
            </span>
          </Link>

          <div className="desktop-breadcrumb" hidden={!!user}>
            Workspace <ChevronRight size={12} />
            <strong>
              {navigation.find((item) => item.to === pathname)?.label ?? 'Minha conta'}
            </strong>
          </div>

          {user && <JoseAccountSummary />}

          <div className="header-actions">
            {demo && <span className="demo-label">DEMO</span>}
            <Button
              size="icon"
              variant="ghost"
              aria-label="Alternar tema"
              title="Alternar tema"
              onClick={() => setLight(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="notification-button"
              aria-label="Notificações"
              title="Notificações"
              onClick={() => setNotifications(!notifications)}
            >
              <Bell />
              <i />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="avatar header-avatar"
              onClick={() => setMore(true)}
              aria-label="Minha conta"
              title="Minha conta"
            >
              {account?.name.slice(0, 2).toUpperCase() ?? 'S'}
            </Button>
          </div>
        </header>

        {notifications && (
          <div className="notifications-panel">
            <div className="section-heading">
              <strong>Notificações</strong>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifications(false)}
                aria-label="Fechar notificações"
              >
                <X />
              </Button>
            </div>
            <p>
              {demo
                ? 'Mariana Costa está esperando sua resposta.'
                : 'Você está em dia. Nenhuma nova notificação.'}
            </p>
            {demo && (
              <Button variant="outline" asChild>
                <Link to="/conversas">
                  Ver conversa
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
        )}

        <main className="main-content">{children}</main>

        {demo && (
          <Link to="/conversas" className="human-alert">
            <span className="alert-bot">
              <JoseMark small />
            </span>
            <span>
              <strong>
                Sérgio <span>· cliente esperando você</span>
              </strong>
              <small>Mariana Costa precisa de uma mãozinha.</small>
            </span>
            <span className="alert-cta">
              ABRIR CONVERSA <ArrowUpRight size={15} />
            </span>
          </Link>
        )}

        <nav className="bottom-nav" aria-label="Navegação principal">
          {bottom.map(({ to, label, icon: Icon }) => (
            <Button key={to} variant="nav" asChild>
              <Link
                to={to}
                className={`${pathname === to ? 'selected' : ''} ${
                  label === 'Ranking' ? 'ranking-nav' : ''
                }`}
              >
                <span>
                  <Icon />
                </span>
                {label}
              </Link>
            </Button>
          ))}
          <Button variant="nav" onClick={() => setMore(true)}>
            <span>
              <Grid2X2 />
            </span>
            Mais
          </Button>
        </nav>
      </div>

      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="more-sheet">
          <SheetHeader>
            <SheetTitle>
              Mais possibilidades<span className="gradient-text">.</span>
            </SheetTitle>
          </SheetHeader>

          <p className="nav-caption">OPERAÇÃO</p>
          <div className="more-grid">
            {operacaoItems.map((item) => (
              <Button variant="ghost" asChild key={item.name}>
                <Link
                  to={item.to}
                  params={item.section ? { section: item.section } : {}}
                  onClick={() => setMore(false)}
                >
                  <item.icon />
                  {item.name}
                </Link>
              </Button>
            ))}
          </div>

          <p className="nav-caption">CONTA</p>
          <div className="more-grid">
            {contaItems.map((item) => (
              <Button variant="ghost" asChild key={item.name}>
                <Link
                  to={item.to}
                  params={item.section ? { section: item.section } : {}}
                  onClick={() => setMore(false)}
                >
                  <item.icon />
                  {item.name}
                </Link>
              </Button>
            ))}
          </div>

          <Button variant="outline" className="w-full mt-6" onClick={signOut}>
            <LogOut />
            Sair da conta
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}