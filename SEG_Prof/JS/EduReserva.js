
        import { initializeApp } from "firebase/app";
        import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";
        import { getFirestore, collection, addDoc, deleteDoc, doc, updateDoc, query, orderBy, onSnapshot } from "firebase/firestore";
      import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";


    import { 
        textoReferenciasPadrao, 
        feriadosFixos, 
        sabadosLetivos, 
        materiasTecnicas, 
        disciplinasPorTurma, 
        gradePorTurma 
    } from '../../Banco_Dados/dadosGlobais.js';

        const { useState, useEffect, useMemo } = React;

        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        const db = getFirestore(app);

        // --- UTILITÁRIOS ---
        const getHojeStr = () => {
            const tzoffset = (new Date()).getTimezoneOffset() * 60000;
            return (new Date(Date.now() - tzoffset)).toISOString().split('T')[0];
        };
        const addDays = (dateStr, days) => {
            const date = new Date(dateStr + 'T12:00:00');
            date.setDate(date.getDate() + days);
            return date.toISOString().split('T')[0];
        };
        const formatDateBR = (dateStr) => dateStr.split('-').reverse().join('/');
        
        const tabelaHorarios = {
            "1ª Aula (13:00)": { inicio: "13:00", fim: "13:48" },
            "2ª Aula (13:48)": { inicio: "13:48", fim: "14:36" },
            "3ª Aula (14:36)": { inicio: "14:36", fim: "15:24" },
            "4ª Aula (15:24)": { inicio: "15:24", fim: "16:12" },
            "5ª Aula (16:12)": { inicio: "16:12", fim: "17:00" }
        };

        const updateThemeRGB = (theme) => {
            const rgb = theme === 'dark' ? '30, 41, 59' : '255, 255, 255';
            document.documentElement.style.setProperty('--card-bg-rgb', rgb);
        };

        function Relogio() {
            const [time, setTime] = useState(new Date());
            useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
            return (
                <div style={{ background: 'var(--input-bg)', color: 'var(--text-main)', padding: '0.6rem 1.2rem', borderRadius: '50px', fontWeight: '800', display: 'flex', gap: '8px', alignItems: 'center', border: '1px solid var(--border)' }}>
                    <i className="fa-regular fa-clock" style={{color: 'var(--primary)'}}></i>
                    <span className="time-text">{time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
            );
        }

        function useToast() {
            const [toasts, setToasts] = useState([]);
            const showToast = (message, type = 'success') => {
                const id = Date.now();
                setToasts(prev => [...prev, { id, message, type }]);
                setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
            };
            const ToastContainer = () => (
                <div className="toast-container">
                    {toasts.map(t => (
                        <div key={t.id} className={`toast animate-fade-up`} style={{background: t.type === 'success' ? 'var(--success)' : 'var(--danger)'}}>
                            <i className={`fa-solid ${t.type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'} fa-lg`}></i>
                            {t.message}
                        </div>
                    ))}
                </div>
            );
            return { showToast, ToastContainer };
        }

        function MainApp() {
            const [user, setUser] = useState(null);
            const [loading, setLoading] = useState(true);
            const [activeTab, setActiveTab] = useState('dashboard');
            const [isGuest, setIsGuest] = useState(false);
            const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
            
            const [reservas, setReservas] = useState([]);
            const [professores, setProfessores] = useState([]);
            const [recursos, setRecursos] = useState([]);
            const [turmas, setTurmas] = useState([]);

            const { showToast, ToastContainer } = useToast();

            useEffect(() => {
                const unsubAuth = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
                document.documentElement.setAttribute('data-theme', theme);
                updateThemeRGB(theme);
                
                const unsubR = onSnapshot(query(collection(db, "reservas"), orderBy("data", "desc")), s => setReservas(s.docs.map(d => ({id: d.id, ...d.data()}))));
                const unsubP = onSnapshot(query(collection(db, "professores"), orderBy("nome")), s => setProfessores(s.docs.map(d => ({id: d.id, ...d.data()}))));
                const unsubRec = onSnapshot(query(collection(db, "recursos"), orderBy("nome")), s => setRecursos(s.docs.map(d => ({id: d.id, ...d.data()}))));
                const unsubT = onSnapshot(query(collection(db, "turmas"), orderBy("nome")), s => setTurmas(s.docs.map(d => ({id: d.id, ...d.data()}))));

                return () => { unsubAuth(); unsubR(); unsubP(); unsubRec(); unsubT(); };
            }, [theme]);

            // Piloto Automático
            useEffect(() => {
                const interval = setInterval(() => {
                    const agora = new Date();
                    const hoje = getHojeStr();
                    const horaAtualStr = agora.getHours().toString().padStart(2, '0') + ':' + agora.getMinutes().toString().padStart(2, '0');

                    reservas.forEach(r => {
                        if (r.data === hoje && tabelaHorarios[r.hora]) {
                            const { inicio, fim } = tabelaHorarios[r.hora];
                            let statusCorreto = r.status;
                            if (horaAtualStr >= fim && r.status !== 'Devolvido') statusCorreto = 'Devolvido';
                            else if (horaAtualStr >= inicio && horaAtualStr < fim && r.status === 'Pendente') statusCorreto = 'Em Uso';

                            if (statusCorreto !== r.status) updateDoc(doc(db, "reservas", r.id), { status: statusCorreto }).catch(e => console.error(e));
                        }
                    });
                }, 60000);
                return () => clearInterval(interval);
            }, [reservas]);

            const alternarTema = () => {
                const novo = theme === 'light' ? 'dark' : 'light';
                setTheme(novo);
                localStorage.setItem('theme', novo);
                updateThemeRGB(novo);
            };

            if (!user && !isGuest && !loading) {
                return (
                    <div className="login-wrapper">
                        <ToastContainer />
                        <div className="login-glass-card animate-fade-up">
                            <div style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg, var(--primary), #818cf8)', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', margin: '0 auto 2rem', boxShadow: '0 10px 25px rgba(79, 70, 229, 0.4)' }}>
                                <i className="fa-solid fa-graduation-cap fa-3x"></i>
                            </div>
                            <h1 style={{ fontSize: '2.2rem', fontWeight: 900, marginBottom: '0.5rem', color: 'var(--text-main)', letterSpacing: '-1px' }}>EduReserva</h1>
                            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '2.5rem', fontWeight: '600' }}>Gestão Inteligente Escolar</p>
                            
                            <button onClick={() => setIsGuest(true)} className="btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', marginBottom: '2rem' }}>
                                <i className="fa-regular fa-eye"></i> Acesso Público (Leitura)
                            </button>
                            
                            <div style={{ borderTop: '1px solid rgba(100, 116, 139, 0.2)', paddingTop: '1.5rem', textAlign: 'left' }}>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>Acesso Administrativo</p>
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    try { await signInWithEmailAndPassword(auth, e.target.email.value, e.target.senha.value); } 
                                    catch(err) { showToast("Credenciais inválidas.", "error"); }
                                }} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                    <input name="email" type="email" placeholder="E-mail" className="input-group" style={{background: 'rgba(255,255,255,0.5)'}} required />
                                    <input name="senha" type="password" placeholder="Senha" className="input-group" style={{background: 'rgba(255,255,255,0.5)'}} required />
                                    <button type="submit" style={{ background: 'var(--text-main)', color: 'var(--card-bg)', fontWeight: '800', padding: '1.2rem', borderRadius: '16px', fontSize: '1rem', marginTop: '5px' }}>Entrar no Painel</button>
                                </form>
                            </div>
                        </div>
                    </div>
                );
            }

            if (loading) return <div style={{height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-color)'}}><i className="fa-solid fa-circle-notch fa-spin fa-3x" style={{color: 'var(--primary)'}}></i></div>;

            return (
                <div className="app-container">
                    <ToastContainer />
                    
                    <aside className="sidebar no-print">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '2rem' }}>
                            <div style={{width:'45px', height:'45px', background:'var(--primary)', borderRadius:'14px', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontSize:'1.2rem', boxShadow: '0 4px 10px rgba(79, 70, 229, 0.3)'}}><i className="fa-solid fa-graduation-cap"></i></div>
                            <h2 style={{ margin: 0, fontWeight: 900, fontSize: '1.5rem', letterSpacing: '-0.5px' }}>EduReserva</h2>
                        </div>

                        <nav>
                            <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')} style={{ padding: '1rem', borderRadius: '16px', textAlign: 'left', background: activeTab === 'dashboard' ? 'var(--primary-light)' : 'transparent', color: activeTab === 'dashboard' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: '800', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <i className="fa-solid fa-calendar-check"></i> <span>Painel do Dia</span>
                            </button>
                            
                            {user && (
                                <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => setActiveTab('admin')} style={{ padding: '1rem', borderRadius: '16px', textAlign: 'left', background: activeTab === 'admin' ? 'var(--primary-light)' : 'transparent', color: activeTab === 'admin' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: '800', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                    <i className="fa-solid fa-sliders"></i> <span>Administração</span>
                                </button>
                            )}
                            
                            <button className="mobile-only-btn" onClick={alternarTema} style={{ padding: '1rem', borderRadius: '16px', textAlign: 'left', background: 'transparent', color: 'var(--text-muted)', fontWeight: '800', fontSize: '1.05rem', display: 'none', alignItems: 'center', gap: '15px' }}>
                                <i className={`fa-solid ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i> <span style={{display:'none'}}>Tema</span>
                            </button>
                        </nav>

                        <div className="sidebar-footer" style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '15px', padding: '1.5rem', background: 'var(--input-bg)', borderRadius: '24px' }}>
                            <div style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px'}}>
                                <div style={{minWidth: '40px', height: '40px', borderRadius: '12px', background: 'var(--card-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold'}}>{user ? 'A' : 'V'}</div>
                                <div style={{overflow: 'hidden'}}>
                                    <p style={{margin: 0, fontWeight: 800, fontSize: '0.95rem', whiteSpace: 'nowrap'}}>{user ? 'Coordenador' : 'Visitante'}</p>
                                    <p style={{margin: 0, fontSize: '0.8rem', color: user ? 'var(--success)' : 'var(--warning)', fontWeight: '700', whiteSpace: 'nowrap'}}>{user ? 'Acesso Total' : 'Somente Leitura'}</p>
                                </div>
                            </div>
                            <div style={{display: 'flex', gap: '10px'}}>
                                <button onClick={alternarTema} style={{ flex: 1, padding: '0.8rem', borderRadius: '12px', background: 'var(--card-bg)', border: '1px solid var(--border)', color: 'var(--text-main)' }} title="Alternar Tema"><i className={`fa-solid ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i></button>
                                <button onClick={() => { setIsGuest(false); signOut(auth); }} style={{ flex: 1, padding: '0.8rem', borderRadius: '12px', background: 'var(--danger-light)', color: 'var(--danger)' }} title="Sair"><i className="fa-solid fa-right-from-bracket"></i></button>
                            </div>
                        </div>
                    </aside>

                    <main className="main-content">
                        {activeTab === 'dashboard' ? (
                            <TelaAgendamentos user={user} reservas={reservas} db={db} professores={professores} recursos={recursos} turmas={turmas} showToast={showToast} addDays={addDays} getHojeStr={getHojeStr} formatDateBR={formatDateBR} />
                        ) : (
                            <TelaConfiguracoes db={db} professores={professores} recursos={recursos} turmas={turmas} reservas={reservas} showToast={showToast} formatDateBR={formatDateBR} />
                        )}
                    </main>
                </div>
            );
        }

        // --- TELA DE AGENDAMENTOS ---
        function TelaAgendamentos({ user, reservas, db, professores, recursos, turmas, showToast, addDays, getHojeStr, formatDateBR }) {
            const [modalAberto, setModalAberto] = useState(false);
            const [dataEscolhida, setDataEscolhida] = useState(getHojeStr());
            const [isSubmitting, setIsSubmitting] = useState(false);
            
            // Estado para os múltiplos horários
            const [horasSelecionadas, setHorasSelecionadas] = useState([]);
            
            const listaDia = useMemo(() => reservas.filter(r => r.data === dataEscolhida), [reservas, dataEscolhida]);

            const mudarStatus = async (id, statusNovo) => {
                await updateDoc(doc(db, "reservas", id), { status: statusNovo });
            };

            const toggleHora = (hora) => {
                if(horasSelecionadas.includes(hora)) {
                    setHorasSelecionadas(prev => prev.filter(h => h !== hora));
                } else {
                    if(horasSelecionadas.length >= 3) {
                        showToast("Você só pode selecionar até 3 horários.", "warning");
                        return;
                    }
                    setHorasSelecionadas(prev => [...prev, hora]);
                }
            }

            return (
                <div className="animate-fade-up">
                    <header className="glass-header no-print">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--card-bg)', padding: '6px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                            <button onClick={() => setDataEscolhida(addDays(dataEscolhida, -1))} style={{ padding: '8px 12px', borderRadius: '14px', background: 'transparent', color: 'var(--text-muted)' }}><i className="fa-solid fa-chevron-left"></i></button>
                            <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--primary)', flex: 1, textAlign: 'center' }}>{dataEscolhida === getHojeStr() ? 'Hoje' : formatDateBR(dataEscolhida)}</span>
                            <button onClick={() => setDataEscolhida(addDays(dataEscolhida, 1))} style={{ padding: '8px 12px', borderRadius: '14px', background: 'transparent', color: 'var(--text-muted)' }}><i className="fa-solid fa-chevron-right"></i></button>
                        </div>
                        
                        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                            <Relogio />
                            {user && (
                                <button onClick={() => { setHorasSelecionadas([]); setModalAberto(true); }} className="btn-primary" style={{padding: '0.8rem 1.5rem'}}>
                                    <i className="fa-solid fa-plus"></i> <span className="hide-mobile">NOVA</span>
                                </button>
                            )}
                        </div>
                    </header>

                    <div className="content-padding">
                        {listaDia.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'transparent' }}>
                                <i className="fa-regular fa-calendar-check fa-4x" style={{color: 'var(--border)', marginBottom: '1rem'}}></i>
                                <h2 style={{ fontSize: '1.8rem', margin: '0 0 10px 0', color: 'var(--text-muted)' }}>Agenda Livre</h2>
                                <p style={{ fontSize: '1rem', color: 'var(--text-muted)', opacity: 0.8 }}>Não há reservas agendadas para este dia.</p>
                            </div>
                        ) : (
                            <div className="card-grid">
                                {listaDia.map(r => (
                                    <div key={r.id} className="ticket-card" style={{ opacity: r.status === 'Devolvido' ? 0.6 : 1 }}>
                                        <div className="ticket-header">
                                            <div className="avatar" style={{ background: r.profCor || 'var(--primary)' }}>{r.profNome?.charAt(0)}</div>
                                            <div style={{overflow: 'hidden'}}>
                                                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{r.profNome}</h3>
                                                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '700' }}>{r.profMateria}</span>
                                            </div>
                                        </div>
                                        
                                        <div className="ticket-body">
                                            <div className="info-row"><div className="info-icon"><i className="fa-solid fa-laptop-file"></i></div> {r.recurso}</div>
                                            <div className="info-row"><div className="info-icon"><i className="fa-solid fa-users"></i></div> Turma: {r.turma}</div>
                                            <div className="info-row"><div className="info-icon"><i className="fa-regular fa-clock"></i></div> {r.hora}</div>
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            <div className={`status-pill ${r.status === 'Em Uso' ? 'pill-uso' : r.status === 'Devolvido' ? 'pill-devolvido' : 'pill-pendente'}`}>
                                                {r.status === 'Em Uso' && <div className="live-dot"></div>}
                                                {r.status === 'Em Uso' ? 'EM USO AGORA' : r.status === 'Devolvido' ? 'Devolvido' : 'Aguardando'}
                                            </div>
                                            
                                            {/* Botões de Ação - Aparecem apenas para o Admin */}
                                            {user && (
                                                <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                    {r.status === 'Pendente' && <button onClick={() => mudarStatus(r.id, 'Em Uso')} style={{ background: 'var(--success-light)', color: 'var(--success)', padding: '0.8rem', borderRadius: '12px', fontWeight: 'bold' }}>Iniciar</button>}
                                                    {r.status === 'Em Uso' && <button onClick={() => mudarStatus(r.id, 'Devolvido')} style={{ background: 'var(--border)', color: 'var(--text-main)', padding: '0.8rem', borderRadius: '12px', fontWeight: 'bold' }}>Devolver</button>}
                                                    {r.status === 'Devolvido' && <button onClick={() => mudarStatus(r.id, 'Pendente')} style={{ background: 'transparent', color: 'var(--text-muted)', padding: '0.8rem', borderRadius: '12px', fontWeight: 'bold', gridColumn: 'span 2' }}><i className="fa-solid fa-rotate-left"></i> Desfazer</button>}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {modalAberto && (
                        <div className="modal-overlay" onClick={(e) => { if(e.target === e.currentTarget) setModalAberto(false) }}>
                            <div className="modal-content animate-fade-up">
                                <button onClick={() => setModalAberto(false)} style={{ position: 'absolute', top: '20px', right: '20px', width: '40px', height: '40px', borderRadius: '50%', background: 'var(--input-bg)', color: 'var(--text-muted)' }}><i className="fa-solid fa-xmark"></i></button>
                                
                                <h2 style={{ fontSize: '1.8rem', marginBottom: '2rem', color: 'var(--text-main)', fontWeight: 900 }}>Novo Agendamento</h2>
                                
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    
                                    if(horasSelecionadas.length === 0) {
                                        showToast("Selecione ao menos 1 horário.", "error");
                                        return;
                                    }

                                    setIsSubmitting(true);
                                    const fd = new FormData(e.target);
                                    const dateVal = fd.get('data');
                                    const recursoVal = fd.get('recurso');
                                    
                                    // Verifica conflitos para TODOS os horários escolhidos antes de salvar
                                    for(const h of horasSelecionadas) {
                                        if(reservas.find(r => r.recurso === recursoVal && r.data === dateVal && r.hora === h && r.status !== 'Devolvido')) {
                                            showToast(`Recurso já ocupado na ${h}!`, "error"); 
                                            setIsSubmitting(false);
                                            return;
                                        }
                                    }

                                    const p = professores.find(x => x.id === fd.get('prof'));
                                    
                                    try {
                                        // Salva múltiplas reservas caso tenha selecionado mais de um horário
                                        await Promise.all(horasSelecionadas.map(h => 
                                            addDoc(collection(db, "reservas"), {
                                                profId: p.id, profNome: p.nome, profCor: p.cor, profMateria: p.materia,
                                                recurso: recursoVal, turma: fd.get('turma'), data: dateVal, hora: h, status: 'Pendente'
                                            })
                                        ));
                                        
                                        setModalAberto(false);
                                        showToast("Reserva(s) salva(s) com sucesso!");
                                    } catch (err) {
                                        showToast("Erro ao salvar.", "error");
                                    }
                                    setIsSubmitting(false);
                                }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    
                                    <div style={{background: 'var(--bg-color)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border)'}}>
                                        <label style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Docente Responsável</label>
                                        <select name="prof" className="input-group" required>
                                            <option value="">Selecione...</option>
                                            {professores.map(p => <option key={p.id} value={p.id}>{p.nome} - {p.materia}</option>)}
                                        </select>
                                    </div>
                                    
                                    <div className="form-grid" style={{background: 'var(--bg-color)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
                                        <div>
                                            <label style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Equipamento</label>
                                            <select name="recurso" className="input-group" required>
                                                <option value="">Selecione...</option>
                                                {recursos.map(r => <option key={r.id} value={r.nome}>{r.nome}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Turma</label>
                                            <select name="turma" className="input-group" required>
                                                <option value="">Selecione...</option>
                                                {turmas.map(t => <option key={t.id} value={t.nome}>{t.nome}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    
                                    <div style={{background: 'var(--bg-color)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
                                        <label style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Data da Reserva</label>
                                        <input 
                                            type="date" 
                                            name="data" 
                                            min={getHojeStr()} 
                                            defaultValue={dataEscolhida} 
                                            className="input-group" 
                                            required 
                                            onChange={(e) => {
                                                if(e.target.value) {
                                                    // Checagem segura de fuso horário para evitar bugs de domingo
                                                    const [year, month, day] = e.target.value.split('-');
                                                    const dateObj = new Date(year, month - 1, day);
                                                    
                                                    // Domingo é o dia 0
                                                    if(dateObj.getDay() === 0) {
                                                        showToast("Não são permitidas reservas aos Domingos.", "error");
                                                        e.target.value = ''; // Limpa o campo
                                                    }
                                                }
                                            }}
                                        />
                                    </div>

                                    <div style={{background: 'var(--bg-color)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
                                        <label style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>Horários (Máx. 3)</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {Object.keys(tabelaHorarios).map(h => {
                                                const isSelected = horasSelecionadas.includes(h);
                                                const [aula, hora] = h.split(' (');
                                                return (
                                                    <div 
                                                        key={h} 
                                                        className={`hour-pill ${isSelected ? 'selected' : ''}`}
                                                        onClick={() => toggleHora(h)}
                                                    >
                                                        <span>{aula}</span>
                                                        <span style={{fontSize: '0.8rem', opacity: 0.8}}>({hora}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ padding: '1.2rem', fontSize: '1.1rem', marginTop: '0.5rem', borderRadius: '16px' }}>
                                        {isSubmitting ? <><i className="fa-solid fa-spinner fa-spin"></i> Salvando...</> : "Confirmar Reserva"}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        // --- TELA DE CONFIGURAÇÕES (ADMIN) ---
        function TelaConfiguracoes({ db, professores, recursos, turmas, reservas, showToast, formatDateBR }) {
            const [aba, setAba] = useState('cadastros');

            const apagar = async (tabela, id) => {
                if(confirm("Remover este item?")) {
                    await deleteDoc(doc(db, tabela, id));
                    showToast("Removido com sucesso!");
                }
            };

            return (
                <div className="animate-fade-up content-padding">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
                        <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: 0 }}>Controle do Sistema</h1>
                        
                        <div className="segmented-control">
                            <button className={aba === 'cadastros' ? 'active' : ''} onClick={() => setAba('cadastros')}>Dados Base</button>
                            <button className={aba === 'historico' ? 'active' : ''} onClick={() => setAba('historico')}>Log Geral</button>
                        </div>
                    </div>

                    {aba === 'cadastros' && (
                        <div className="form-grid admin-cards-grid">
                            <div style={{ background: 'var(--card-bg)', borderRadius: '24px', padding: '1.5rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                                <h2 style={{ marginBottom: '1.5rem', fontSize: '1.3rem' }}>Docentes</h2>
                                <form onSubmit={async (e) => {
                                    e.preventDefault();
                                    await addDoc(collection(db, "professores"), { nome: e.target.nome.value, materia: e.target.materia.value, cor: e.target.cor.value });
                                    e.target.reset(); showToast("Salvo!");
                                }} style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--bg-color)', padding: '1rem', borderRadius: '16px', marginBottom: '1.5rem' }}>
                                    <input name="nome" placeholder="Nome do Docente" className="input-group" required style={{background: 'var(--card-bg)'}} />
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <input name="materia" placeholder="Disciplina" className="input-group" required style={{background: 'var(--card-bg)'}} />
                                        <input name="cor" type="color" defaultValue="#4f46e5" style={{ minWidth: '50px', height: '100%', padding: '0', borderRadius: '12px', border: 'none', background: 'transparent' }} />
                                    </div>
                                    <button type="submit" className="btn-primary" style={{ padding: '0.8rem', borderRadius: '12px' }}>Adicionar</button>
                                </form>
                                <div style={{ maxHeight: '300px', overflowY: 'auto', paddingRight: '5px' }}>
                                    {professores.map(p => (
                                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--input-bg)', borderRadius: '12px', marginBottom: '10px', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '700', fontSize: '0.95rem' }}>
                                                <div style={{ minWidth: '12px', height: '12px', borderRadius: '50%', background: p.cor }}></div>
                                                {p.nome}
                                            </div>
                                            <button onClick={() => apagar("professores", p.id)} style={{ color: 'var(--danger)', background: 'var(--danger-light)', width: '30px', height: '30px', borderRadius: '8px' }}><i className="fa-solid fa-trash"></i></button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div style={{ background: 'var(--card-bg)', borderRadius: '24px', padding: '1.5rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                                    <h2 style={{ marginBottom: '1.2rem', fontSize: '1.3rem' }}>Equipamentos</h2>
                                    <form onSubmit={async (e) => { e.preventDefault(); await addDoc(collection(db, "recursos"), { nome: e.target.item.value }); e.target.reset(); }} style={{ display: 'flex', gap: '10px', marginBottom: '1.5rem' }}>
                                        <input name="item" placeholder="Ex: Datashow" className="input-group" required />
                                        <button className="btn-primary" style={{borderRadius: '12px', padding: '0 1.2rem'}}><i className="fa-solid fa-plus"></i></button>
                                    </form>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                        {recursos.map(r => (
                                            <span key={r.id} style={{ background: 'var(--input-bg)', padding: '6px 12px', borderRadius: '50px', fontSize: '0.9rem', fontWeight: '700', display: 'flex', gap: '8px', alignItems: 'center', border: '1px solid var(--border)' }}>
                                                {r.nome} <i className="fa-solid fa-xmark" onClick={() => apagar("recursos", r.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}></i>
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ background: 'var(--card-bg)', borderRadius: '24px', padding: '1.5rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                                    <h2 style={{ marginBottom: '1.2rem', fontSize: '1.3rem' }}>Turmas</h2>
                                    <form onSubmit={async (e) => { e.preventDefault(); await addDoc(collection(db, "turmas"), { nome: e.target.turma.value }); e.target.reset(); }} style={{ display: 'flex', gap: '10px', marginBottom: '1.5rem' }}>
                                        <input name="turma" placeholder="Ex: 9º Ano B" className="input-group" required />
                                        <button className="btn-primary" style={{borderRadius: '12px', padding: '0 1.2rem'}}><i className="fa-solid fa-plus"></i></button>
                                    </form>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                        {turmas.map(t => (
                                            <span key={t.id} style={{ background: 'var(--input-bg)', padding: '6px 12px', borderRadius: '50px', fontSize: '0.9rem', fontWeight: '700', display: 'flex', gap: '8px', alignItems: 'center', border: '1px solid var(--border)' }}>
                                                {t.nome} <i className="fa-solid fa-xmark" onClick={() => apagar("turmas", t.id)} style={{ color: 'var(--danger)', cursor: 'pointer' }}></i>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {aba === 'historico' && (
                        <div className="table-responsive" style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-color)' }}>
                                        <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Data</th>
                                        <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Responsável</th>
                                        <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Recurso</th>
                                        <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Turma</th>
                                        <th style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Excluir</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reservas.map(r => (
                                        <tr key={r.id} style={{ borderBottom: '1px solid var(--bg-color)' }}>
                                            <td style={{ padding: '1rem', fontWeight: '800' }}>{formatDateBR(r.data)}</td>
                                            <td style={{ padding: '1rem', fontWeight: '700', color: 'var(--primary)' }}>{r.profNome}</td>
                                            <td style={{ padding: '1rem', fontWeight: '600' }}>{r.recurso}</td>
                                            <td style={{ padding: '1rem' }}>{r.turma} <br/><span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>{r.hora}</span></td>
                                            <td style={{ padding: '1rem', textAlign: 'center' }}>
                                                <button onClick={() => apagar("reservas", r.id)} style={{ color: 'var(--danger)', background: 'var(--danger-light)', width: '35px', height: '35px', borderRadius: '10px' }}><i className="fa-solid fa-trash-can"></i></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<MainApp />);
