import { useState, useEffect } from 'react';
import { Users, FileText, DollarSign, Settings, Plus, Send, Check, Clock, X, Copy, Trash2 } from 'lucide-react';
import axios from 'axios';

const API = 'http://localhost:3001/api';

// Components
function Sidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'dashboard', icon: DollarSign, label: 'Dashboard' },
    { id: 'faturas', icon: FileText, label: 'Faturas' },
    { id: 'clientes', icon: Users, label: 'Clientes' },
    { id: 'config', icon: Settings, label: 'Configurações' },
  ];

  return (
    <aside style={{
      width: '260px',
      background: '#12121a',
      borderRight: '1px solid #2a2a3e',
      padding: '20px',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{ padding: '20px 0', borderBottom: '1px solid #2a2a3e', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '1.5em', background: 'linear-gradient(90deg, #25D366, #00d9ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 'bold' }}>
          💸 PIX Fatura Pro
        </h1>
        <p style={{ fontSize: '0.8em', color: '#6b7280', marginTop: '5px' }}>Faturamento Automático</p>
      </div>

      <nav style={{ flex: 1 }}>
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              width: '100%',
              padding: '14px 16px',
              background: activeTab === item.id ? '#1e1e2e' : 'transparent',
              border: 'none',
              borderRadius: '10px',
              color: activeTab === item.id ? '#fff' : '#9ca3af',
              cursor: 'pointer',
              marginBottom: '8px',
              fontSize: '0.95em',
              transition: 'all 0.2s',
              borderLeft: activeTab === item.id ? '3px solid #25D366' : '3px solid transparent'
            }}
          >
            <item.icon size={20} />
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

function StatsCards({ stats }) {
  const cards = [
    { label: 'Faturas Pagas', value: stats.total_faturas || 0, color: '#25D366', icon: Check },
    { label: 'Valor Total', value: `R$ ${(stats.valor_total || 0).toFixed(2)}`, color: '#00d9ff', icon: DollarSign },
    { label: 'Pendentes', value: stats.pendentes || 0, color: '#fbbf24', icon: Clock },
    { label: 'Clientes', value: stats.clientes || 0, color: '#8b5cf6', icon: Users },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
      {cards.map((card, i) => (
        <div key={i} style={{
          background: '#12121a',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #2a2a3e'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: '#6b7280', fontSize: '0.85em' }}>{card.label}</span>
            <card.icon size={20} style={{ color: card.color }} />
          </div>
          <div style={{ fontSize: '2em', fontWeight: 'bold', color: card.color, marginTop: '10px' }}>
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function Faturas({ onNavigate }) {
  const [faturas, setFaturas] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [novaFatura, setNovaFatura] = useState({ cliente_id: '', itens: [{ descricao: '', quantidade: 1, valor: 0 }] });

  useEffect(() => {
    loadFaturas();
    loadClientes();
  }, []);

  const loadFaturas = async () => {
    const res = await axios.get(`${API}/faturas`);
    setFaturas(res.data);
  };

  const loadClientes = async () => {
    const res = await axios.get(`${API}/clientes`);
    setClientes(res.data);
  };

  const criarFatura = async () => {
    const empresa = await axios.get(`${API}/empresas`);
    const valor_total = novaFatura.itens.reduce((acc, item) => acc + (item.quantidade * item.valor), 0);
    
    await axios.post(`${API}/faturas`, {
      empresa_id: empresa.data?.id,
      cliente_id: novaFatura.cliente_id,
      itens: novaFatura.itens,
      valor_total,
      data_vencimento: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      chave_pix: empresa.data?.chave_pix || 'pix@email.com'
    });
    
    setShowModal(false);
    setNovaFatura({ cliente_id: '', itens: [{ descricao: '', quantidade: 1, valor: 0 }] });
    loadFaturas();
  };

  const adicionarItem = () => {
    setNovaFatura({
      ...novaFatura,
      itens: [...novaFatura.itens, { descricao: '', quantidade: 1, valor: 0 }]
    });
  };

  const atualizarItem = (index, campo, valor) => {
    const itens = [...novaFatura.itens];
    itens[index][campo] = valor;
    setNovaFatura({ ...novaFatura, itens });
  };

  const statusColors = {
    pendente: '#fbbf24',
    pago: '#25D366',
    vencido: '#ef4444'
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.5em' }}>Faturas</h2>
        <button onClick={() => setShowModal(true)} style={{
          background: '#25D366',
          color: '#000',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '10px',
          fontWeight: '600',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Plus size={20} /> Nova Fatura
        </button>
      </div>

      <div style={{ background: '#12121a', borderRadius: '16px', border: '1px solid #2a2a3e', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#1a1a2e' }}>
              <th style={{ padding: '16px', textAlign: 'left', color: '#9ca3af' }}>Número</th>
              <th style={{ padding: '16px', textAlign: 'left', color: '#9ca3af' }}>Cliente</th>
              <th style={{ padding: '16px', textAlign: 'right', color: '#9ca3af' }}>Valor</th>
              <th style={{ padding: '16px', textAlign: 'center', color: '#9ca3af' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'center', color: '#9ca3af' }}>Vencimento</th>
              <th style={{ padding: '16px', textAlign: 'center', color: '#9ca3af' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {faturas.map(fatura => (
              <tr key={fatura.id} style={{ borderBottom: '1px solid #2a2a3e' }}>
                <td style={{ padding: '16px', fontWeight: '600' }}>#{fatura.numero}</td>
                <td style={{ padding: '16px' }}>{fatura.cliente_nome}</td>
                <td style={{ padding: '16px', textAlign: 'right', fontWeight: '600', color: '#00d9ff' }}>
                  R$ {fatura.valor_total.toFixed(2)}
                </td>
                <td style={{ padding: '16px', textAlign: 'center' }}>
                  <span style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    background: `${statusColors[fatura.status]}20`,
                    color: statusColors[fatura.status],
                    fontSize: '0.85em',
                    fontWeight: '600'
                  }}>
                    {fatura.status}
                  </span>
                </td>
                <td style={{ padding: '16px', textAlign: 'center', color: '#9ca3af' }}>
                  {new Date(fatura.data_vencimento).toLocaleDateString('pt-BR')}
                </td>
                <td style={{ padding: '16px', textAlign: 'center' }}>
                  {fatura.status === 'pendente' && (
                    <button style={{
                      background: '#25D366',
                      color: '#000',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '0.85em'
                    }} onClick={() => axios.patch(`${API}/faturas/${fatura.id}/pagar`).then(loadFaturas)}>
                      ✓ Marcar Pago
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowModal(false)}>
          <div style={{
            background: '#12121a',
            borderRadius: '20px',
            padding: '30px',
            width: '600px',
            maxHeight: '80vh',
            overflow: 'auto'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.3em', marginBottom: '20px' }}>Nova Fatura</h3>
            
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#9ca3af' }}>Cliente</label>
              <select
                value={novaFatura.cliente_id}
                onChange={e => setNovaFatura({ ...novaFatura, cliente_id: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#1a1a2e',
                  border: '1px solid #2a2a3e',
                  borderRadius: '10px',
                  color: '#fff'
                }}
              >
                <option value="">Selecione um cliente</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#9ca3af' }}>Itens</label>
              {novaFatura.itens.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <input
                    placeholder="Descrição"
                    value={item.descricao}
                    onChange={e => atualizarItem(i, 'descricao', e.target.value)}
                    style={{ flex: 2, padding: '12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '10px', color: '#fff' }}
                  />
                  <input
                    type="number"
                    placeholder="Qtd"
                    value={item.quantidade}
                    onChange={e => atualizarItem(i, 'quantidade', parseInt(e.target.value))}
                    style={{ width: '60px', padding: '12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '10px', color: '#fff' }}
                  />
                  <input
                    type="number"
                    placeholder="Valor"
                    value={item.valor}
                    onChange={e => atualizarItem(i, 'valor', parseFloat(e.target.value))}
                    style={{ width: '100px', padding: '12px', background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '10px', color: '#fff' }}
                  />
                </div>
              ))}
              <button onClick={adicionarItem} style={{
                background: 'transparent',
                border: '1px dashed #2a2a3e',
                color: '#9ca3af',
                padding: '10px',
                borderRadius: '10px',
                width: '100%',
                cursor: 'pointer'
              }}>+ Adicionar Item</button>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={{
                background: 'transparent',
                border: '1px solid #2a2a3e',
                color: '#9ca3af',
                padding: '12px 24px',
                borderRadius: '10px',
                cursor: 'pointer'
              }}>Cancelar</button>
              <button onClick={criarFatura} style={{
                background: '#25D366',
                color: '#000',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: '600',
                cursor: 'pointer'
              }}>Criar Fatura</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [novoCliente, setNovoCliente] = useState({ nome: '', email: '', telefone: '', cpf_cnpj: '', endereco: '' });

  useEffect(() => {
    loadClientes();
  }, []);

  const loadClientes = async () => {
    const res = await axios.get(`${API}/clientes`);
    setClientes(res.data);
  };

  const criarCliente = async () => {
    const empresa = await axios.get(`${API}/empresas`);
    await axios.post(`${API}/clientes`, { ...novoCliente, empresa_id: empresa.data?.id });
    setShowModal(false);
    setNovoCliente({ nome: '', email: '', telefone: '', cpf_cnpj: '', endereco: '' });
    loadClientes();
  };

  const excluirCliente = async (id) => {
    await axios.delete(`${API}/clientes/${id}`);
    loadClientes();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.5em' }}>Clientes</h2>
        <button onClick={() => setShowModal(true)} style={{
          background: '#8b5cf6',
          color: '#fff',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '10px',
          fontWeight: '600',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Plus size={20} /> Novo Cliente
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
        {clientes.map(cliente => (
          <div key={cliente.id} style={{
            background: '#12121a',
            borderRadius: '16px',
            padding: '20px',
            border: '1px solid #2a2a3e',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontWeight: '600', marginBottom: '5px' }}>{cliente.nome}</h3>
                <p style={{ color: '#9ca3af', fontSize: '0.9em' }}>{cliente.email}</p>
                <p style={{ color: '#9ca3af', fontSize: '0.85em', marginTop: '10px' }}>{cliente.telefone}</p>
              </div>
              <button onClick={() => excluirCliente(cliente.id)} style={{
                background: 'transparent',
                border: 'none',
                color: '#ef4444',
                cursor: 'pointer',
                padding: '5px'
              }}>
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowModal(false)}>
          <div style={{
            background: '#12121a',
            borderRadius: '20px',
            padding: '30px',
            width: '500px'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.3em', marginBottom: '20px' }}>Novo Cliente</h3>
            
            {['nome', 'email', 'telefone', 'cpf_cnpj', 'endereco'].map(campo => (
              <div key={campo} style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: '#9ca3af', textTransform: 'capitalize' }}>{campo}</label>
                <input
                  value={novoCliente[campo]}
                  onChange={e => setNovoCliente({ ...novoCliente, [campo]: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: '#1a1a2e',
                    border: '1px solid #2a2a3e',
                    borderRadius: '10px',
                    color: '#fff'
                  }}
                />
              </div>
            ))}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={{
                background: 'transparent',
                border: '1px solid #2a2a3e',
                color: '#9ca3af',
                padding: '12px 24px',
                borderRadius: '10px',
                cursor: 'pointer'
              }}>Cancelar</button>
              <button onClick={criarCliente} style={{
                background: '#8b5cf6',
                color: '#fff',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: '600',
                cursor: 'pointer'
              }}>Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Configuracoes() {
  const [empresa, setEmpresa] = useState({ nome: '', cnpj: '', endereco: '', chave_pix: '', email: '', telefone: '' });

  useEffect(() => {
    loadEmpresa();
  }, []);

  const loadEmpresa = async () => {
    const res = await axios.get(`${API}/empresas`);
    if (res.data) setEmpresa(res.data);
  };

  const salvar = async () => {
    if (empresa.id) {
      await axios.put(`${API}/empresas/${empresa.id}`, empresa);
    } else {
      await axios.post(`${API}/empresas`, empresa);
    }
    loadEmpresa();
  };

  return (
    <div>
      <h2 style={{ fontSize: '1.5em', marginBottom: '20px' }}>Configurações</h2>
      
      <div style={{ background: '#12121a', borderRadius: '16px', padding: '30px', border: '1px solid #2a2a3e' }}>
        <h3 style={{ marginBottom: '20px', color: '#8b5cf6' }}>Dados da Empresa</h3>
        
        {['nome', 'cnpj', 'endereco', 'chave_pix', 'email', 'telefone'].map(campo => (
          <div key={campo} style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#9ca3af', textTransform: 'capitalize' }}>
              {campo === 'chave_pix' ? 'Chave PIX' : campo}
            </label>
            <input
              value={empresa[campo] || ''}
              onChange={e => setEmpresa({ ...empresa, [campo]: e.target.value })}
              style={{
                width: '100%',
                padding: '14px',
                background: '#1a1a2e',
                border: '1px solid #2a2a3e',
                borderRadius: '10px',
                color: '#fff',
                fontSize: '1em'
              }}
            />
          </div>
        ))}

        <button onClick={salvar} style={{
          background: '#25D366',
          color: '#000',
          border: 'none',
          padding: '14px 30px',
          borderRadius: '10px',
          fontWeight: '600',
          cursor: 'pointer',
          marginTop: '10px'
        }}>
          Salvar Configurações
        </button>
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({});

  useEffect(() => {
    if (activeTab === 'dashboard') {
      axios.get(`${API}/stats`).then(res => setStats(res.data));
    }
  }, [activeTab]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main style={{ flex: 1, padding: '30px', overflow: 'auto' }}>
        {activeTab === 'dashboard' && <StatsCards stats={stats} />}
        {activeTab === 'dashboard' && <Faturas onNavigate={setActiveTab} />}
        {activeTab === 'faturas' && <Faturas onNavigate={setActiveTab} />}
        {activeTab === 'clientes' && <Clientes />}
        {activeTab === 'config' && <Configuracoes />}
      </main>
    </div>
  );
}

export default App;
