import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Search, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { JoseShell } from '@/components/jose-shell';
import { useJose } from '@/components/jose-provider';
import { PageHeading, StageBadge } from '@/components/jose-common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { initials, apps } from '@/lib/jose-data';
import { joseHead } from '@/lib/jose-head';
import { JOSE_BACKEND_URL, joseBackendHeaders } from '@/lib/jose-backend';

export const Route = createFileRoute('/_authenticated/clientes')({
  head: () =>
    joseHead(
      'Clientes',
      'Organize sua base de clientes e testes da revenda Sigma no Sérgio.'
    ),
  component: Clients,
});

function Clients() {
  const { clients, token, demo, addDemoClient, refresh } = useJose();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [app, setApp] = useState('ZUXO PLAYER');
  const [pending, setPending] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setPending(true);

    if (demo) {
      addDemoClient({
        id: crypto.randomUUID(),
        name: name.trim(),
        phone,
        app,
        status: 'Ativo',
      });
    } else if (token) {
      try {
        const res = await fetch(`${JOSE_BACKEND_URL}/api/sigma/clients`, {
          method: 'POST',
          headers: joseBackendHeaders(token),
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
            app,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || 'Não foi possível adicionar o cliente.');
          setPending(false);
          return;
        }
        refresh();
      } catch {
        toast.error('Erro de conexão ao salvar o cliente.');
        setPending(false);
        return;
      }
    }

    setOpen(false);
    setName('');
    setPhone('');
    setPending(false);
    toast.success('Cliente adicionado.');
  }

  return (
    <JoseShell>
      <PageHeading
        title="Gente que faz sua revenda crescer."
        subtitle={`${clients.length} clientes na sua base.`}
      >
        <Button className="brand-button" onClick={() => setOpen(true)}>
          <Plus />
          Novo cliente
        </Button>
      </PageHeading>

      <div className="search-toolbar">
        <div className="search-box">
          <Search />
          <Input
            aria-label="Buscar cliente"
            placeholder="Buscar nome ou telefone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <div className="client-grid">
        {clients
          .filter((client) =>
            `${client.name} ${client.phone}`.toLowerCase().includes(search.toLowerCase())
          )
          .map((client) => (
            <article className="panel client-card" key={client.id}>
              <div className="client-top">
                <span className="avatar">{initials(client.name)}</span>
                <div>
                  <h3>{client.name}</h3>
                  <p>{client.phone || 'Telefone não informado'}</p>
                </div>
              </div>
              <div className="client-bottom">
                <span>{client.app}</span>
                <StageBadge stage={client.status === 'Ativo' ? 'ATIVO' : 'TESTE'} />
              </div>
            </article>
          ))}
      </div>

      {!clients.length && (
        <div className="empty-state">
          <Users size={32} />
          <h2>Sua base começa aqui.</h2>
          <p>Adicione o primeiro cliente da sua revenda.</p>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="modal-panel">
          <DialogHeader>
            <DialogTitle>Novo cliente</DialogTitle>
            <DialogDescription>Uma nova pessoa na sua base.</DialogDescription>
          </DialogHeader>
          <form onSubmit={add}>
            <div className="form-field">
              <label htmlFor="client-name">Nome</label>
              <Input
                id="client-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
              />
            </div>
            <div className="form-field">
              <label htmlFor="client-phone">Telefone</label>
              <Input
                id="client-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={30}
              />
            </div>
            <div className="form-field">
              <label htmlFor="client-app">Aplicativo</label>
              <select
                id="client-app"
                value={app}
                onChange={(event) => setApp(event.target.value)}
              >
                {apps.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="w-full brand-button" disabled={pending}>
              {pending ? 'Salvando...' : 'Adicionar cliente'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </JoseShell>
  );
}