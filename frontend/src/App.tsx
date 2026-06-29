import { useEffect, useState } from 'react';
import { clearToken, createTicket, getDashboardSummary, getMe, getTickets, login, setToken, updateTicketStatus } from './api';
import type { DashboardSummary, Ticket, User } from './types';

const priorityLabels: Record<string, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

const statusLabels: Record<string, string> = {
  OPEN: 'Aberto',
  TRIAGE: 'Triagem',
  IN_PROGRESS: 'Em atendimento',
  WAITING_USER: 'Aguardando usuário',
  WAITING_THIRD_PARTY: 'Aguardando terceiro',
  WAITING_APPROVAL: 'Aguardando aprovação',
  RESOLVED: 'Resolvido',
  CLOSED: 'Fechado',
  CANCELED: 'Cancelado',
};

const adminGroups = [
  {
    title: 'Gerenciar',
    items: [
      'Usuários',
      'Grupos',
      'Papéis',
      'Organizações',
      'Visão Geral',
      'Módulos de texto',
      'Macros',
      'Modelos',
      'Tags',
      'Calendários',
      'SLAs',
      'Gatilho',
      'Links públicos',
      'Webhook',
      'Agendador',
      'Perfil de Relatório',
      'Contagem de Tempo',
      'Base de Conhecimento',
    ],
  },
  {
    title: 'Canais',
    items: ['website', 'Formulário', 'Email', 'Chat', 'WhatsApp'],
  },
  {
    title: 'Sistema',
    items: ['Integrações', 'Segurança', 'Logs', 'Backup'],
  },
];

const adminDescriptions: Record<string, string> = {
  Usuários: 'Gerencie contas, permissões, departamentos e acesso ao sistema.',
  Grupos: 'Organize equipes de atendimento, filas e responsáveis por área.',
  Papéis: 'Defina o que administradores, técnicos, gestores e solicitantes podem acessar.',
  Organizações: 'Cadastre empresas, áreas internas e unidades atendidas.',
  SLAs: 'Configure tempos de resposta, resolução e prioridades por criticidade.',
  Gatilho: 'Automatize ações quando um chamado é criado, atualizado ou resolvido.',
  Email: 'Configure caixas de entrada, notificações e respostas automáticas.',
  Webhook: 'Envie eventos para ferramentas externas de monitoramento e automação.',
};

function LoginScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('admin@deskops.local');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      setToken(result.accessToken);
      onLogin(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao autenticar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div>
          <span className="brand-badge">DeskOps</span>
          <h1>Help Desk para TI e DevOps</h1>
          <p>Chamados, SLA, incidentes, deploys e rastreabilidade técnica em um único lugar.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label>
            E-mail
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>

          <label>
            Senha
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>

          {error && <div className="error-box">{error}</div>}

          <button disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </section>
    </main>
  );
}

function AdminScreen() {
  const [activeItem, setActiveItem] = useState('Usuários');
  const description =
    adminDescriptions[activeItem] || 'Configure regras, cadastros e preferências operacionais deste módulo.';

  return (
    <section className="admin-layout">
      <aside className="admin-sidebar" aria-label="Menu de administração">
        {adminGroups.map((group) => (
          <div className="admin-group" key={group.title}>
            <h2>{group.title}</h2>
            <nav>
              {group.items.map((item) => (
                <button
                  className={item === activeItem ? 'active' : ''}
                  key={item}
                  type="button"
                  onClick={() => setActiveItem(item)}
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>
        ))}
      </aside>

      <section className="admin-detail">
        <div className="admin-detail-header">
          <div>
            <span>Administração</span>
            <h2>{activeItem}</h2>
            <p>{description}</p>
          </div>
          <button type="button">Novo</button>
        </div>

        <div className="admin-toolbar">
          <input placeholder={`Buscar em ${activeItem}`} />
          <select defaultValue="active">
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
            <option value="all">Todos</option>
          </select>
        </div>

        <div className="admin-table">
          <div className="admin-table-row header">
            <span>Nome</span>
            <span>Status</span>
            <span>Atualizado</span>
          </div>
          {['Administrador DeskOps', 'Técnico DevOps', 'Usuário Solicitante'].map((name, index) => (
            <div className="admin-table-row" key={`${activeItem}-${name}`}>
              <span>{activeItem === 'Usuários' ? name : `${activeItem} ${index + 1}`}</span>
              <span><strong>Ativo</strong></span>
              <span>Hoje</span>
            </div>
          ))}
        </div>

        <div className="admin-settings-grid">
          <article>
            <h3>Permissões</h3>
            <label>
              <input type="checkbox" defaultChecked />
              Visível para administradores
            </label>
            <label>
              <input type="checkbox" defaultChecked />
              Registrar alterações no histórico
            </label>
          </article>
          <article>
            <h3>Automação</h3>
            <label>
              <input type="checkbox" />
              Enviar notificação ao atualizar
            </label>
            <label>
              <input type="checkbox" />
              Aplicar regra em chamados novos
            </label>
          </article>
        </div>
      </section>
    </section>
  );
}

function SummaryCards({ summary }: { summary: DashboardSummary | null }) {
  const cards = [
    { label: 'Total', value: summary?.total ?? 0 },
    { label: 'Abertos', value: summary?.open ?? 0 },
    { label: 'Em atendimento', value: summary?.inProgress ?? 0 },
    { label: 'Críticos', value: summary?.critical ?? 0 },
    { label: 'SLA vencido', value: summary?.slaExpired ?? 0 },
    { label: 'Resolvidos', value: summary?.resolved ?? 0 },
  ];

  return (
    <section className="cards-grid">
      {cards.map((card) => (
        <article className="metric-card" key={card.label}>
          <span>{card.label}</span>
          <strong>{card.value}</strong>
        </article>
      ))}
    </section>
  );
}

function NewTicketForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState('Falha no deploy da API');
  const [description, setDescription] = useState('Pipeline falhou no ambiente de produção e precisa de análise.');
  const [priority, setPriority] = useState('HIGH');
  const [environment, setEnvironment] = useState('PRODUCTION');
  const [affectedSystem, setAffectedSystem] = useState('sicarf-api');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);

    try {
      await createTicket({
        title,
        description,
        priority,
        type: 'INCIDENT',
        environment,
        affectedSystem,
      });
      setTitle('');
      setDescription('');
      setAffectedSystem('');
      onCreated();
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Novo chamado</h2>
        <span>MVP</span>
      </div>

      <form className="ticket-form" onSubmit={handleSubmit}>
        <label>
          Título
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex: VPN indisponível" />
        </label>

        <label>
          Descrição
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Descreva o problema ou solicitação" />
        </label>

        <div className="form-row">
          <label>
            Prioridade
            <select value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option value="LOW">Baixa</option>
              <option value="MEDIUM">Média</option>
              <option value="HIGH">Alta</option>
              <option value="CRITICAL">Crítica</option>
            </select>
          </label>

          <label>
            Ambiente
            <select value={environment} onChange={(event) => setEnvironment(event.target.value)}>
              <option value="PRODUCTION">Produção</option>
              <option value="HOMOLOGATION">Homologação</option>
              <option value="DEVELOPMENT">Desenvolvimento</option>
              <option value="QA">QA</option>
            </select>
          </label>
        </div>

        <label>
          Sistema afetado
          <input value={affectedSystem} onChange={(event) => setAffectedSystem(event.target.value)} placeholder="Ex: sicarf-api" />
        </label>

        <button disabled={loading}>{loading ? 'Criando...' : 'Criar chamado'}</button>
      </form>
    </section>
  );
}

function TicketList({ tickets, onRefresh }: { tickets: Ticket[]; onRefresh: () => void }) {
  async function moveToInProgress(ticket: Ticket) {
    await updateTicketStatus(ticket.id, 'IN_PROGRESS');
    onRefresh();
  }

  async function resolveTicket(ticket: Ticket) {
    await updateTicketStatus(ticket.id, 'RESOLVED');
    onRefresh();
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Chamados</h2>
        <span>{tickets.length} registros</span>
      </div>

      <div className="ticket-list">
        {tickets.map((ticket) => (
          <article className="ticket-card" key={ticket.id}>
            <div className="ticket-main">
              <div>
                <strong>#{ticket.number} — {ticket.title}</strong>
                <p>{ticket.description}</p>
                <small>
                  Sistema: {ticket.affectedSystem || 'Não informado'} · Ambiente: {ticket.environment || 'Não informado'}
                </small>
              </div>
              <div className="ticket-tags">
                <span className={`tag priority-${ticket.priority.toLowerCase()}`}>{priorityLabels[ticket.priority]}</span>
                <span className="tag">{statusLabels[ticket.status]}</span>
              </div>
            </div>

            <div className="ticket-actions">
              <button type="button" onClick={() => moveToInProgress(ticket)}>Atender</button>
              <button type="button" onClick={() => resolveTicket(ticket)}>Resolver</button>
            </div>
          </article>
        ))}

        {tickets.length === 0 && <div className="empty-state">Nenhum chamado encontrado.</div>}
      </div>
    </section>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'desk' | 'admin'>('desk');

  async function loadData() {
    const [summaryData, ticketData] = await Promise.all([getDashboardSummary(), getTickets()]);
    setSummary(summaryData);
    setTickets(ticketData);
  }

  useEffect(() => {
    async function bootstrap() {
      try {
        const currentUser = await getMe();
        setUser(currentUser);
        await loadData();
      } catch {
        clearToken();
      } finally {
        setLoading(false);
      }
    }

    bootstrap();
  }, []);

  async function handleLogin(loggedUser: User) {
    setUser(loggedUser);
    await loadData();
  }

  function logout() {
    clearToken();
    setUser(null);
    setView('desk');
  }

  if (loading) {
    return <div className="loading">Carregando DeskOps...</div>;
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <span className="brand-badge">DeskOps</span>
          <h1>{view === 'admin' ? 'Administração' : 'Dashboard de atendimento'}</h1>
        </div>
        <div className="topbar-actions">
          <div className="view-switch">
            <button className={view === 'desk' ? 'active' : ''} type="button" onClick={() => setView('desk')}>
              Atendimento
            </button>
            <button className={view === 'admin' ? 'active' : ''} type="button" onClick={() => setView('admin')}>
              Administração
            </button>
          </div>

          <div className="user-box">
            <span>{user.name}</span>
            <small>{user.role}</small>
            <button onClick={logout}>Sair</button>
          </div>
        </div>
      </header>

      {view === 'admin' ? (
        <AdminScreen />
      ) : (
        <>
          <SummaryCards summary={summary} />

          <div className="content-grid">
            <NewTicketForm onCreated={loadData} />
            <TicketList tickets={tickets} onRefresh={loadData} />
          </div>
        </>
      )}
    </main>
  );
}

export default App;
