import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type Client, type Conversation } from '@/lib/jose-data';
import type { JoseAccount, NatvLoginResult } from '@/lib/natv-auth';
import { readJoseSession, saveJoseSession, clearJoseSession, JOSE_AUTH_EVENT } from '@/lib/jose-session';

const API_BASE = (
  import.meta.env.VITE_API_URL || 'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type JoseContext = {
  user: NatvLoginResult['user'] | null;
  token: string | null;
  account: JoseAccount | null;
  accountError: string | null;
  demo: boolean;
  clients: Client[];
  conversations: Conversation[];
  loading: boolean;
  login: (session: NatvLoginResult) => void;
  updateUser: (patch: Partial<NatvLoginResult['user']>) => void;
  logout: () => void;
  refresh: () => void;
  addDemoClient: (client: Client) => void;
  pauseDemo: (id: string, paused: boolean) => void;
};

const Context = createContext<JoseContext | null>(null);

function formatExpDate(exp: unknown): string {
  if (!exp) return 'Ativo no painel';
  const raw = String(exp).trim();
  const brMatch = raw.match(/^(\d{2}\/\d{2}\/\d{4})/);
  if (brMatch) return `Vence em ${brMatch[1]}`;
  const ms = typeof exp === 'number' ? (exp < 1e12 ? exp * 1000 : exp) : Date.parse(raw);
  if (Number.isNaN(ms)) return raw;
  return `Vence em ${new Date(ms).toLocaleDateString('pt-BR')}`;
}

export function JoseProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<NatvLoginResult | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const queryClient = useQueryClient();

  useEffect(() => {
    const restore = () => {
      setSession(readJoseSession());
      setAuthReady(true);
    };
    const sync = () => {
      queryClient.clear();
      restore();
    };
    restore();
    window.addEventListener('storage', sync);
    window.addEventListener(JOSE_AUTH_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(JOSE_AUTH_EVENT, sync);
    };
  }, [queryClient]);

  const syncCredits = useCallback(async (token: string | null, force = false) => {
    if (!token) return;
    try {
      const url = `${API_BASE}/api/reseller/sync-credits${force ? '?force=1' : ''}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();

      const rawCredits = data.sigma_credits ?? data.natv_credits ?? data.credits;
      const nextCredits = rawCredits !== undefined && rawCredits !== null ? Number(rawCredits) : undefined;
      const nextWallet =
        data.wallet_balance !== undefined && data.wallet_balance !== null
          ? Number(data.wallet_balance)
          : undefined;

      if (nextCredits === undefined && nextWallet === undefined) return;

      setSession((prev) => {
        if (!prev) return prev;
        const creditsChanged = nextCredits !== undefined && prev.user.natv_credits !== nextCredits;
        const walletChanged = nextWallet !== undefined && Number(prev.user.wallet_balance) !== nextWallet;
        if (!creditsChanged && !walletChanged) return prev;

        const updated: NatvLoginResult = {
          ...prev,
          user: {
            ...prev.user,
            ...(nextCredits !== undefined ? { natv_credits: nextCredits } : {}),
            ...(nextWallet !== undefined ? { wallet_balance: nextWallet } : {}),
          },
        };
        saveJoseSession(updated);
        return updated;
      });
    } catch {
      // mantém saldo atual em caso de falha temporária
    }
  }, []);

  const loadSigmaClients = useCallback(async (token: string | null) => {
    if (!token) {
      setClients([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/sigma/clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();

      const rawList = Array.isArray(data.clients) ? data.clients : [];
      const defaultApp = data.source === 'notifique' ? 'Notifique' : 'Sigma';
      const mapped: Client[] = rawList.map((c: Record<string, unknown>, idx: number) => ({
        id: String(c.id ?? c.username ?? idx),
        name: String(c.username ?? c.name ?? c.login ?? 'Cliente Sigma'),
        phone: String(
          c.phone ?? c.whatsapp ?? formatExpDate(c.exp_date ?? c.expires_at ?? c.expiration ?? c.vencimento)
        ),
        app: String(c.package ?? c.package_name ?? c.plan ?? defaultApp),
        status: 'Ativo',
      }));
      setClients(mapped);
    } catch {
      // mantém lista atual em caso de falha temporária
    }
  }, []);

  useEffect(() => {
    const activeToken = session?.token ?? null;
    if (!activeToken) return;

    void loadSigmaClients(activeToken);
    void syncCredits(activeToken, true);

    const interval = window.setInterval(() => {
      void syncCredits(activeToken, false);
    }, 30000);

    const onFocus = () => {
      void syncCredits(activeToken, true);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [session?.token, loadSigmaClients, syncCredits]);

  function login(result: NatvLoginResult) {
    saveJoseSession(result);
    setSession(result);
    setAuthReady(true);
    window.dispatchEvent(new Event(JOSE_AUTH_EVENT));
  }

  function logout() {
    clearJoseSession();
    setSession(null);
    setClients([]);
    queryClient.clear();
    window.dispatchEvent(new Event(JOSE_AUTH_EVENT));
  }

  function updateUser(patch: Partial<NatvLoginResult['user']>) {
    const current = readJoseSession();
    if (!current || current.user.id !== session?.user.id) return;
    const next = { ...current, user: { ...current.user, ...patch, id: current.user.id } };
    saveJoseSession(next);
    setSession(next);
    window.dispatchEvent(new Event(JOSE_AUTH_EVENT));
  }

  return (
    <Context.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        account: session?.user ?? null,
        accountError: null,
        demo: false,
        clients,
        conversations: [],
        loading: !authReady,
        login,
        updateUser,
        logout,
        refresh: () => {
          void queryClient.invalidateQueries();
          void loadSigmaClients(session?.token ?? null);
          void syncCredits(session?.token ?? null, true);
        },
        addDemoClient: () => {},
        pauseDemo: () => {},
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useJose() {
  const context = useContext(Context);
  if (!context) throw new Error('Sérgio context missing');
  return context;
}