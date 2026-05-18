
    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
    import { getFirestore, collection, addDoc, getDocs, doc, setDoc, getDoc, query, where, deleteDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
    import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
     import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";


    import { 
        textoReferenciasPadrao, 
        feriadosFixos, 
        sabadosLetivos, 
        materiasTecnicas, 
        disciplinasPorTurma, 
        gradePorTurma 
    } from '../../Banco_Dados/dadosGlobais.js';

    
    const app = initializeApp(firebaseConfig); 
    const db = getFirestore(app);
    const auth = getAuth(app);

    let usuarioAtual = null;
    let perfilUsuario = { nome: "", componente: "", turma: "", metodologia: "", avaliacao: "" };
    let peisNuvem = [];
    let autoSaveTimeout = null;
    let hasUnsavedChanges = false; // Flag de proteção contra perda de dados

    document.getElementById('per_inicio').value = new Date().toISOString().split('T')[0];

    // --- FUNÇÕES GERAIS E UI ---
    
    // Auto Resize Textareas
    window.autoResizeTextarea = function(el) {
        el.style.height = 'auto';
        el.style.height = (el.scrollHeight) + 'px';
    };
    document.querySelectorAll('.auto-resize').forEach(tx => {
        tx.setAttribute('style', 'height:' + (tx.scrollHeight) + 'px;overflow-y:hidden;');
        tx.addEventListener("input", function() { window.autoResizeTextarea(this); }, false);
    });

    window.atualizarStatusSalvamento = function(status) {
        const container = document.getElementById('status-salvamento');
        const icon = document.getElementById('status-icon');
        const text = document.getElementById('status-text');
        
        container.style.display = 'flex';
        container.classList.remove('saving', 'saved');
        
        if(status === 'saving') {
            container.classList.add('saving');
            icon.innerText = '⏳'; text.innerText = 'Salvando Rascunho...';
            hasUnsavedChanges = true;
        } else if (status === 'saved') {
            container.classList.add('saved');
            icon.innerText = '✅'; text.innerText = 'Rascunho Salvo';
        } else if (status === 'cloud') {
            container.classList.add('saved');
            icon.innerText = '☁️'; text.innerText = 'Salvo na Nuvem';
            hasUnsavedChanges = false;
        }
    };

    window.addEventListener('beforeunload', function (e) {
        if (hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    window.inserirTexto = function(idCampo, texto) {
        let el = document.getElementById(idCampo);
        if(el.value.includes(texto)) { window.mostrarToast("⚠️ Já adicionado!", "warning"); return; } 
        
        if(idCampo === 'recursos_didaticos' || idCampo === 'avaliacao' || idCampo === 'observacoes') {
            if(el.value.trim() !== '') el.value += '\n';
            el.value += '• ' + texto;
        } else {
            if(el.value.trim() !== '') el.value += '\n\n';
            el.value += texto;
        }
        window.autoResizeTextarea(el);
        window.triggerAutoSave();
        window.mostrarToast("💡 Inserido!");
    };

    // --- TABELA DE ESTRATÉGIAS DINÂMICAS ---
    window.adicionarLinhaEstrategia = function(a='', d='', r='') {
        const tbody = document.getElementById('tbody-estrategias');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="acao-input" list="sugestoes_acoes" placeholder="Ação/Estratégia..." value="${a}" oninput="window.triggerAutoSave()"></td>
            <td><input type="text" class="data-input" list="lista_periodos" placeholder="Período..." value="${d}" oninput="window.triggerAutoSave()"></td>
            <td><input type="text" class="resp-input" list="lista_responsaveis" placeholder="Responsável..." value="${r}" oninput="window.triggerAutoSave()"></td>
            <td><button class="btn btn-danger" style="padding: 14px; border-radius: 8px;" onclick="window.removerLinhaEstrategia(this)" title="Remover">X</button></td>
        `;
        tbody.appendChild(tr);
    };

    window.removerLinhaEstrategia = function(btn) {
        const tr = btn.closest('tr');
        if(document.querySelectorAll('#tbody-estrategias tr').length > 1) { tr.remove(); window.triggerAutoSave(); } 
        else { alert("O PEI exige pelo menos uma ação/estratégia."); }
    };
    window.adicionarLinhaEstrategia();

    // --- TEMPLATES INTELIGENTES (LAUDOS) ---
    window.aplicarTemplate = function(tipo) {
        let confirmacao = confirm(`Aplicar o Template para ${tipo}? Os textos da Seção 2 serão sobrescritos.`);
        if(!confirmacao) return;

        const templates = {
            'TEA': {
                h: "Estudante diagnosticado com TEA (Transtorno do Espectro Autista), nível de suporte 1. Faz acompanhamento fonoaudiológico e psicológico regular no contraturno.",
                c: "Apresenta sensibilidade sensorial a ruídos altos e certa dificuldade em transições bruscas de rotina. Necessita de antecipação de comandos e previsibilidade das aulas.",
                a: "Hiperfoco em [INSERIR TEMA]. Demonstra excelente memória visual e sente-se seguro com rotinas bem estruturadas e previsíveis.",
                b: "Dificuldade na comunicação pragmática (interpretação de ironias e duplo sentido) e em interações em grandes grupos. Baixa tolerância a frustrações não antecipadas."
            },
            'TDAH': {
                h: "Estudante em acompanhamento contínuo devido a diagnóstico de TDAH (Transtorno de Déficit de Atenção e Hiperatividade), em uso regular de medicação.",
                c: "O transtorno gera impactos diretos nas funções executivas, dificultando o planejamento, a organização temporal e a manutenção do foco prolongado.",
                a: "Possui alta energia, criatividade aguçada e grande facilidade com atividades dinâmicas, práticas e tecnológicas que ofereçam feedback imediato.",
                b: "Dificuldade expressiva em manter o foco em leituras extensas, impulsividade nas respostas orais e desorganização com o material escolar."
            },
            'DI': {
                h: "Estudante apresenta Deficiência Intelectual (DI) leve, acompanhado por equipe neuropediátrica e atendimento especializado na sala de recursos.",
                c: "Apresenta ritmo próprio de aprendizagem, necessitando de mediação constante para a compreensão de conceitos abstratos.",
                a: "Apresenta facilidade e engajamento com atividades manuais, artísticas, lúdicas, uso de material concreto e associação de imagens simples e diretas.",
                b: "Dificuldade de abstração, interpretação de textos complexos e consolidação de raciocínios lógico-matemáticos."
            }
        };

        let t = templates[tipo];
        
        let el_h = document.getElementById('hist_clinico');
        let el_c = document.getElementById('condicao');
        let el_a = document.getElementById('afinidades');
        let el_b = document.getElementById('barreiras');
        
        el_h.value = t.h; window.autoResizeTextarea(el_h);
        el_c.value = t.c; window.autoResizeTextarea(el_c);
        el_a.value = t.a; window.autoResizeTextarea(el_a);
        el_b.value = t.b; window.autoResizeTextarea(el_b);
        
        window.triggerAutoSave();
        window.mostrarToast(`✨ Template ${tipo} aplicado!`);
    };

    // --- BUSCA DA MATRIZ CURRICULAR ---
    window.buscarMatrizCurricular = async function() {
        const comp = document.getElementById('componente').value;
        if (!comp || !navigator.onLine || !usuarioAtual) return;

        window.mostrarToast("🔄 Buscando BNCC...", "info");

        try {
            const snap = await getDoc(doc(db, "disciplinas", comp.trim().toUpperCase()));
            const tagFalta = "⚠️ Matriz não localizada. Digite manualmente.";

            if (snap.exists()) {
                const d = snap.data();
                const formatField = (val) => {
                    if (!val) return tagFalta;
                    if (Array.isArray(val)) return val.length > 0 ? "• " + val.join("\n• ") : tagFalta;
                    if (typeof val === 'string') return val.trim().length > 0 ? val : tagFalta;
                    return tagFalta;
                };

                const habField = document.getElementById('hab_turma');
                if(!habField.value || habField.value === tagFalta) {
                    habField.value = formatField(d.habilidades || d.Habilidades);
                    window.autoResizeTextarea(habField);
                }

                const objField = document.getElementById('obj_turma');
                if(!objField.value || objField.value === tagFalta) {
                    objField.value = formatField(d.objetos_de_conhecimento || d.objetos_conhecimento || d.ObjetosConhecimento);
                    window.autoResizeTextarea(objField);
                }

                window.mostrarToast("✅ BNCC Carregada!");
                window.triggerAutoSave();
            } else {
                window.mostrarToast("⚠️ BNCC não cadastrada.", "warning");
            }
        } catch (error) {
            window.mostrarToast("❌ Erro ao buscar BNCC.", "error");
        }
    };

    // --- DETECÇÃO DE BIMESTRE ---
    window.definirBimestreAtual = function() {
        const mes = new Date().getMonth() + 1;
        let bim = "Primeiro Bimestre";
        if(mes >= 5 && mes <= 6) bim = "Segundo Bimestre";
        else if(mes >= 8 && mes <= 9) bim = "Terceiro Bimestre";
        else if(mes >= 10) bim = "Quarto Bimestre";
        
        const sel = document.getElementById('periodo');
        if(sel && !sel.value) sel.value = bim;
    };

    // --- UI CONTROLS ---
    window.switchView = function(viewId, el) {
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + viewId).classList.add('active');
        if(el) { document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active')); el.classList.add('active'); }
        document.getElementById('action-bar').style.display = (viewId === 'form-pei') ? 'flex' : 'none';
        
        if(viewId === 'dashboard') window.gerarDashboard();
        if(viewId === 'perfil') window.atualizarDOMPerfil();
        if(viewId === 'form-pei') {
            setTimeout(() => { document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx)); }, 100);
        }
    };

    window.toggleTheme = function() { document.body.classList.toggle('dark-mode'); };
    window.mostrarToast = function(msg, tipo='success') { 
        const t = document.getElementById('toast'); 
        t.innerHTML = msg; 
        t.style.backgroundColor = tipo === 'error' ? 'var(--danger)' : (tipo === 'warning' ? 'var(--warning)' : (tipo === 'info' ? 'var(--info)' : 'var(--primary)'));
        t.style.display = 'block'; 
        setTimeout(() => { t.style.display = 'none'; }, 3500); 
    };
    
    window.iniciarOffline = function() {
        document.getElementById('login-overlay').style.display = 'none';
        document.getElementById('app-layout').style.display = 'flex';
        document.getElementById('status-salvamento').style.display = 'flex';
        let cached = localStorage.getItem('offlinePerfilPEI');
        if(cached) perfilUsuario = JSON.parse(cached);
        window.preencherPerfil();
        window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]);
        window.carregarListaPEIs();
        window.verificarRascunho();
        window.mostrarToast("⚠️ Modo Offline Ativado");
    };

    // --- AUTENTICAÇÃO E PERFIL ---
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            usuarioAtual = user; 
            document.getElementById('login-overlay').style.display = 'none'; 
            document.getElementById('user-controls').style.display = 'flex'; 
            document.getElementById('app-layout').style.display = 'flex'; 
            document.getElementById('user-email').textContent = user.email;
            await carregarPerfil(); 
            await carregarPEIsNuvem(); 
            window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]); 
            window.verificarRascunho();
            window.definirBimestreAtual();
        } else {
            usuarioAtual = null; document.getElementById('login-overlay').style.display = 'flex'; document.getElementById('user-controls').style.display = 'none'; document.getElementById('app-layout').style.display = 'none';
        }
    });

    document.getElementById('btn-login').addEventListener('click', () => { 
        let btn = document.getElementById('btn-login');
        btn.textContent = "Carregando...";
        signInWithEmailAndPassword(auth, document.getElementById('login-email').value, document.getElementById('login-senha').value).catch(err => {
            window.mostrarToast("❌ Erro ao logar.", "error");
            btn.textContent = "Entrar no Sistema";
        }); 
    });
    document.getElementById('btn-logout').addEventListener('click', () => { signOut(auth); });

    async function carregarPerfil() {
        let docSnap = null;
        if(navigator.onLine && usuarioAtual) { try { docSnap = await getDoc(doc(db, "perfis_pei", usuarioAtual.uid)); } catch(e){} }
        if(docSnap && docSnap.exists()) { perfilUsuario = docSnap.data(); localStorage.setItem('offlinePerfilPEI', JSON.stringify(perfilUsuario)); } else { let cached = localStorage.getItem('offlinePerfilPEI'); if(cached) perfilUsuario = JSON.parse(cached); }
        window.preencherPerfil();
    }

    window.atualizarDOMPerfil = function() {
        document.getElementById('prof-nome-perfil').value = perfilUsuario.nome || "";
        document.getElementById('prof-comp-perfil').value = perfilUsuario.componente || "";
        document.getElementById('prof-turma-perfil').value = perfilUsuario.turma || "";
        document.getElementById('prof-metod-perfil').value = perfilUsuario.metodologia || "";
        document.getElementById('prof-aval-perfil').value = perfilUsuario.avaliacao || "";
        setTimeout(() => { document.querySelectorAll('#view-perfil .auto-resize').forEach(tx => window.autoResizeTextarea(tx)); }, 50);
    };

    window.salvarPerfil = async function() {
        perfilUsuario.nome = document.getElementById('prof-nome-perfil').value; 
        perfilUsuario.componente = document.getElementById('prof-comp-perfil').value; 
        perfilUsuario.turma = document.getElementById('prof-turma-perfil').value;
        perfilUsuario.metodologia = document.getElementById('prof-metod-perfil').value;
        perfilUsuario.avaliacao = document.getElementById('prof-aval-perfil').value;
        
        localStorage.setItem('offlinePerfilPEI', JSON.stringify(perfilUsuario));
        if(navigator.onLine && usuarioAtual) { try { await setDoc(doc(db, "perfis_pei", usuarioAtual.uid), perfilUsuario); window.mostrarToast("✅ Perfil Expandido salvo!"); } catch(e){} } else { window.mostrarToast("💾 Salvo Localmente"); }
        window.preencherPerfil();
    };

    window.preencherPerfil = function() {
        let pNome = perfilUsuario.nome ? perfilUsuario.nome.split(' ')[0] : 'Professor(a)';
        document.getElementById('boas-vindas').innerHTML = `Olá, <strong>${pNome}</strong>! 👋`;
        
        if(!document.getElementById('prof_nome').value) document.getElementById('prof_nome').value = perfilUsuario.nome || "";
        if(!document.getElementById('componente').value && perfilUsuario.componente) {
            document.getElementById('componente').value = perfilUsuario.componente;
            window.buscarMatrizCurricular(); 
        }
        if(!document.getElementById('turma').value) document.getElementById('turma').value = perfilUsuario.turma || "";
        
        let el_m = document.getElementById('metodologia');
        let el_a = document.getElementById('avaliacao');
        if(!el_m.value && perfilUsuario.metodologia) { el_m.value = perfilUsuario.metodologia; window.autoResizeTextarea(el_m); }
        if(!el_a.value && perfilUsuario.avaliacao) { el_a.value = perfilUsuario.avaliacao; window.autoResizeTextarea(el_a); }
    };

    window.gerarDashboard = function() {
        let offlinePEIs = JSON.parse(localStorage.getItem('offlinePEIs') || '[]');
        document.getElementById('stat-nuvem').textContent = peisNuvem.length; 
        document.getElementById('stat-offline').textContent = offlinePEIs.length;
    };

    // --- RASCUNHO (AUTOSAVE COM PADRÃO CAMPOS) ---
    window.triggerAutoSave = function() {
        window.atualizarStatusSalvamento('saving');
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => { if(document.getElementById('est_nome').value || document.getElementById('componente').value) salvarRascunhoLocal(); }, 1500);
    };

    function salvarRascunhoLocal() {
        if(document.getElementById('id_pei_nuvem').value !== '') {
            window.atualizarStatusSalvamento('saved');
            return; 
        }
        const camposList = ['est_nome', 'est_numero', 'turma', 'componente', 'prof_nome', 'periodo', 'hist_clinico', 'condicao', 'afinidades', 'barreiras', 'hab_turma', 'hab_adaptadas', 'obj_turma', 'obj_adaptados', 'objetivos', 'metodologia', 'avaliacao', 'per_inicio', 'per_termino', 'recursos_didaticos', 'observacoes'];
        
        var estrategias = []; 
        document.querySelectorAll('#tbody-estrategias tr').forEach(row => { estrategias.push({ acao: row.querySelector('.acao-input').value, data: row.querySelector('.data-input').value, resp: row.querySelector('.resp-input').value }); });

        let rascunho = { campos: {}, estrategias: estrategias };
        camposList.forEach(c => { if(document.getElementById(c)) rascunho.campos[c] = document.getElementById(c).value; });
        
        localStorage.setItem('sardinha_pei_autosave', JSON.stringify(rascunho));
        window.atualizarStatusSalvamento('saved');
    }

    window.verificarRascunho = function() { if(localStorage.getItem('sardinha_pei_autosave')) document.getElementById('draft-overlay').style.display = 'flex'; };
    
    window.descartarRascunho = function() { 
        localStorage.removeItem('sardinha_pei_autosave'); 
        document.getElementById('draft-overlay').style.display = 'none'; 
        window.limparFormulario(true); 
    };
    
    window.restaurarRascunho = function() {
        let r = JSON.parse(localStorage.getItem('sardinha_pei_autosave')); if(!r || !r.campos) return;
        Object.keys(r.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = r.campos[k]; });
        
        document.getElementById('tbody-estrategias').innerHTML = '';
        if(r.estrategias && r.estrategias.length > 0) { r.estrategias.forEach(e => window.adicionarLinhaEstrategia(e.acao, e.data, e.resp)); } 
        else { window.adicionarLinhaEstrategia(); }

        document.getElementById('draft-overlay').style.display = 'none'; 
        window.switchView('form-pei', document.querySelectorAll('.menu-item')[1]);
    };

    window.limparFormulario = function(force=false) {
        if(force || confirm("Apagar todos os dados do formulário?")) {
            document.querySelectorAll('#view-form-pei input:not([type="date"]), #view-form-pei textarea').forEach(el => el.value = '');
            document.getElementById('id_pei_nuvem').value = '';
            
            document.getElementById('per_inicio').value = new Date().toISOString().split('T')[0];
            document.getElementById('tbody-estrategias').innerHTML = ''; window.adicionarLinhaEstrategia();
            
            window.preencherPerfil(); 
            window.definirBimestreAtual();
            localStorage.removeItem('sardinha_pei_autosave');
            document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx));
            hasUnsavedChanges = false;
            document.getElementById('status-salvamento').style.display = 'none';
        }
    };

    // --- SALVAMENTO E ARQUIVO NA NUVEM ---
    async function carregarPEIsNuvem() {
        if(!navigator.onLine || !usuarioAtual) return;
        try { const snap = await getDocs(query(collection(db, "planos_pei"), where("userId", "==", usuarioAtual.uid))); peisNuvem = []; snap.forEach(doc => { let d = doc.data(); d.id = doc.id; d.isOffline = false; peisNuvem.push(d); }); } catch(e) {}
    }

    window.carregarListaPEIs = async function() { if(navigator.onLine) await carregarPEIsNuvem(); window.filtrarPEIs(); };

    window.filtrarPEIs = function() {
        let termo = document.getElementById('filtro-peis').value.toLowerCase();
        let todos = [...JSON.parse(localStorage.getItem('offlinePEIs') || '[]'), ...peisNuvem];
        const container = document.getElementById('container-peis-salvos');
        let html = [];
        todos.forEach(p => {
            let nomeAluno = p.campos?.est_nome || "Aluno Não Identificado";
            let comp = p.campos?.componente || "Sem Componente";
            let turma = p.campos?.turma || "S/ Turma";
            
            if((nomeAluno.toLowerCase().includes(termo) || comp.toLowerCase().includes(termo) || turma.toLowerCase().includes(termo))) {
                let badge = p.isOffline ? '<span style="background:var(--danger); color:white; font-size:11px; padding:4px 10px; border-radius:20px; margin-left:10px; font-weight:700;">Offline</span>' : '';
                html.push(`<div class="card" style="padding:25px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:15px; border-left: 5px solid var(--secondary);">
                    <div><h3 style="margin:0 0 10px 0; font-size:1.2rem;">👤 ${nomeAluno} ${badge}</h3><span style="font-size:0.95rem; font-weight:600; color: var(--secondary); background: #ecfdf5; padding: 6px 12px; border-radius: 8px;">${comp} - ${turma}</span></div>
                    <div style="display:flex; gap:12px;">
                        <button class="btn btn-outline" onclick="window.editarPEI('${p.id}', ${p.isOffline?true:false}, true)" title="Clonar mantém seus dados mas apaga o nome do aluno">📑 Clonar Base</button>
                        <button class="btn" style="background:var(--primary); color:#fff;" onclick="window.editarPEI('${p.id}', ${p.isOffline?true:false}, false)">✏️ Editar</button>
                        <button class="btn btn-danger" onclick="window.excluirPEI('${p.id}', ${p.isOffline?true:false})">🗑️</button>
                    </div>
                </div>`);
            }
        });
        container.innerHTML = html.length > 0 ? html.join('') : "<p style='text-align:center; padding: 30px; font-size: 1.1rem; color: var(--text-muted);'>Nenhum PEI encontrado.</p>";
    };

    window.salvarPEINuvem = async function() {
        var btn = document.getElementById('btn-salvar'); btn.textContent = "⏳ Salvando..."; btn.disabled = true;
        let estNome = document.getElementById('est_nome').value;
        if (!estNome) { alert("Preencha o nome do estudante!"); btn.textContent = "☁️ Salvar PEI na Nuvem"; btn.disabled = false; return; }

        var estrategias = []; 
        document.querySelectorAll('#tbody-estrategias tr').forEach(row => { estrategias.push({ acao: row.querySelector('.acao-input').value, data: row.querySelector('.data-input').value, resp: row.querySelector('.resp-input').value }); });

        const camposList = ['est_nome', 'est_numero', 'turma', 'componente', 'prof_nome', 'periodo', 'hist_clinico', 'condicao', 'afinidades', 'barreiras', 'hab_turma', 'hab_adaptadas', 'obj_turma', 'obj_adaptados', 'objetivos', 'metodologia', 'avaliacao', 'per_inicio', 'per_termino', 'recursos_didaticos', 'observacoes'];
        
        var peiId = document.getElementById('id_pei_nuvem').value || 'local_pei_' + Date.now();
        var peiDados = { id: peiId, userId: usuarioAtual ? usuarioAtual.uid : 'offline_user', campos: {}, estrategias: estrategias };
        camposList.forEach(c => { if(document.getElementById(c)) peiDados.campos[c] = document.getElementById(c).value; });

        if(navigator.onLine && usuarioAtual) {
            try { 
                if(peiId.startsWith('local_')) { 
                    delete peiDados.id; peiDados.dataAtualizacao = serverTimestamp(); 
                    const docRef = await addDoc(collection(db, "planos_pei"), peiDados); 
                    document.getElementById('id_pei_nuvem').value = docRef.id; 
                } else { 
                    peiDados.dataAtualizacao = serverTimestamp(); 
                    await updateDoc(doc(db, "planos_pei", peiId), peiDados); 
                } 
                window.mostrarToast("☁️ PEI salvo na nuvem!"); 
                localStorage.removeItem('sardinha_pei_autosave'); 
                window.atualizarStatusSalvamento('cloud');
                await carregarPEIsNuvem(); 
            } catch(e) { salvarPEIOffline(peiDados); }
        } else { salvarPEIOffline(peiDados); }
        btn.textContent = "☁️ Salvar PEI na Nuvem"; btn.disabled = false;
    };

    function salvarPEIOffline(peiDados) { 
        peiDados.isOffline = true; let offlinePEIs = JSON.parse(localStorage.getItem('offlinePEIs') || '[]'); let index = offlinePEIs.findIndex(p => p.id === peiDados.id); 
        if(index >= 0) offlinePEIs[index] = peiDados; else offlinePEIs.push(peiDados); 
        localStorage.setItem('offlinePEIs', JSON.stringify(offlinePEIs)); localStorage.removeItem('sardinha_pei_autosave'); 
        window.atualizarStatusSalvamento('cloud');
        window.mostrarToast("💾 PEI Salvo Localmente."); 
    }

    window.editarPEI = function(id, isOffline, isClone = false) {
        let pei = isOffline ? JSON.parse(localStorage.getItem('offlinePEIs') || '[]').find(p => p.id === id) : peisNuvem.find(p => p.id === id); if(!pei || !pei.campos) return;
        document.getElementById('id_pei_nuvem').value = isClone ? '' : id; 
        
        Object.keys(pei.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = pei.campos[k]; });
        
        document.getElementById('tbody-estrategias').innerHTML = '';
        if(pei.estrategias && pei.estrategias.length > 0) { pei.estrategias.forEach(e => window.adicionarLinhaEstrategia(e.acao, e.data, e.resp)); } 
        else { window.adicionarLinhaEstrategia(); }

        if(isClone) { 
            document.getElementById('est_nome').value = ""; 
            document.getElementById('est_numero').value = "";
            document.getElementById('hist_clinico').value = "";
            document.getElementById('condicao').value = "";
            document.getElementById('afinidades').value = "";
            document.getElementById('barreiras').value = "";
            window.mostrarToast("📑 Base Clonada! Adicione o novo aluno e aplique os templates.", "info"); 
            hasUnsavedChanges = true;
        }
        
        window.switchView('form-pei', document.querySelectorAll('.menu-item')[1]); window.scrollTo(0,0);
        document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx));
    };

    window.excluirPEI = async function(id, isOffline) {
        if(!confirm("⚠️ Apagar este PEI permanentemente?")) return;
        if(isOffline) { let offlinePEIs = JSON.parse(localStorage.getItem('offlinePEIs') || '[]').filter(p => p.id !== id); localStorage.setItem('offlinePEIs', JSON.stringify(offlinePEIs)); window.carregarListaPEIs(); } 
        else { if(!navigator.onLine || !usuarioAtual) return; await deleteDoc(doc(db, "planos_pei", id)); if(document.getElementById('id_pei_nuvem').value===id) document.getElementById('id_pei_nuvem').value=''; await carregarPEIsNuvem(); window.carregarListaPEIs(); }
    };

    // --- GERADOR DE PDF ---
    function formatarData(dataStr) { if(!dataStr) return "___/___/_____"; const partes = dataStr.split('-'); if(partes.length !== 3) return dataStr; return `${partes[2]}/${partes[1]}/${partes[0]}`; }
    function formatarLista(texto) { if(!texto || !texto.trim()) return "___________________________________________________________________"; const linhas = texto.split('\n'); let html = '<ul class="lista-formatada">'; linhas.forEach(linha => { let limpo = linha.trim(); if(limpo) { if(limpo.startsWith('•') || limpo.startsWith('-')) limpo = limpo.substring(1).trim(); html += `<li>${limpo}</li>`; } }); html += '</ul>'; return html; }

    window.gerarDocumento = function() {
        const d = {
            nome: document.getElementById('est_nome').value || '___________________________',
            num: document.getElementById('est_numero').value || '__',
            turma: document.getElementById('turma').value || '________________',
            comp: document.getElementById('componente').value || '________________',
            prof: document.getElementById('prof_nome').value || '___________________________',
            per: document.getElementById('periodo').value || '________________',
            hClinico: document.getElementById('hist_clinico').value || '-',
            condicao: document.getElementById('condicao').value || '-',
            afinidades: document.getElementById('afinidades').value || '-',
            barreiras: document.getElementById('barreiras').value || '-',
            habTurma: document.getElementById('hab_turma').value || '-',
            habAdapt: document.getElementById('hab_adaptadas').value || '-',
            objTurma: document.getElementById('obj_turma').value || '-',
            objAdapt: document.getElementById('obj_adaptados').value || '-',
            objPei: document.getElementById('objetivos').value || '-',
            metod: document.getElementById('metodologia').value || '-',
            aval: document.getElementById('avaliacao').value || '-',
            pInicio: formatarData(document.getElementById('per_inicio').value),
            pTermino: formatarData(document.getElementById('per_termino').value),
            recursos: formatarLista(document.getElementById('recursos_didaticos').value),
            avaliacaoFormatada: formatarLista(document.getElementById('avaliacao').value),
            observacoes: document.getElementById('observacoes').value.trim(),
            dataAtual: new Date().toLocaleDateString('pt-BR')
        };

        let linhasTabela = "";
        document.querySelectorAll('#tbody-estrategias tr').forEach(tr => {
            let acao = tr.querySelector('.acao-input').value.trim() || " ";
            let data = tr.querySelector('.data-input').value.trim() || " ";
            let resp = tr.querySelector('.resp-input').value.trim() || " ";
            if(acao !== " " || data !== " " || resp !== " ") { linhasTabela += `<tr><td>${acao.replace(/\n/g, '<br>')}</td><td style="text-align:center;">${data}</td><td style="text-align:center;">${resp}</td></tr>`; }
        });
        if(linhasTabela === "") { for(let i=0; i<3; i++) linhasTabela += `<tr><td><br><br></td><td></td><td></td></tr>`; }

        const html = `
            <div class="doc-header">
                <h2>ESTADO DO TOCANTINS</h2>
                <h2>GOVERNO DO ESTADO DO TOCANTINS</h2>
                <h2>SECRETARIA DA EDUCAÇÃO</h2>
                <h2>ESCOLA ESTADUAL ALMEIDA SARDINHA - INEP: 17028809</h2>
                <p>RUA GERALDO DOS REIS VERAS, S/N, SETOR CENTRAL, CEP: 77.720-000 - ITACAJÁ - TO</p>
                <p>FONE: (63) 34391222 E-MAIL: ALMEIDASARDINHA@UE.SEDUC.TO.GOV.BR</p>
                <p style="font-size: 8pt; margin-top:5px;">PALÁCIO ARAGUAIA, EM PALMAS, AOS 14 DIAS DO MÊS DE SETEMBRO DE 1992, 171º DA INDEPENDÊNCIA, 104º DA REPÚBLICA E 4º DO ESTADO.<br>
                AUTORIZAÇÃO DE FUNCIONAMENTO, RESOLUÇÃO CEE/TO Nº 103, 27 JULHO 2021 EJA</p>
            </div>

            <div class="doc-title">PEI - Plano de Ensino Individualizado</div>

            <div class="info-block">
                <p class="info-item"><strong>Turma:</strong> ${d.turma}</p>
                <p class="info-item"><strong>Componente:</strong> ${d.comp}</p>
                <p class="info-item"><strong>Periodicidade:</strong> Definida pelo Professor</p>
                <p class="info-item"><strong>Período:</strong> ${d.per}</p>
                <p class="info-item" style="grid-column: span 2;"><strong>Professor(a):</strong> ${d.prof}</p>
                <p class="info-item" style="grid-column: span 2;"><strong>Estudante:</strong> [${d.num}] ${d.nome.toUpperCase()}</p>
            </div>

            <div class="section-title">Equipe Docente</div>
            <p><strong>Professor Regente:</strong> ${d.prof}</p>
            <p><strong>Equipe de Colaboração:</strong> Equipe Multiprofissional</p>
            <p><strong>Período de Execução:</strong> Bimestral</p>

            <div class="section-title">Especificidades do Estudante</div>
            <p class="subsection-title">Breve histórico clínico e familiar do estudante:</p>
            <div class="text-content">${d.hClinico}</div>
            
            <p class="subsection-title">Breve descrição da condição específica do estudante:</p>
            <div class="text-content">${d.condicao}</div>
            
            <p class="subsection-title">Conhecimentos, habilidades e afinidades do estudante:</p>
            <div class="text-content">${d.afinidades}</div>
            
            <p class="subsection-title">Principais barreiras a serem superadas pelo estudante:</p>
            <div class="text-content">${d.barreiras}</div>

            <div class="section-title" style="page-break-before: auto;">Habilidades e Objeto do Conhecimento (BNCC/DCT)</div>
            <p class="subsection-title">Habilidades da turma (BNCC/DCT):</p>
            <div class="text-content">${d.habTurma}</div>

            <p class="subsection-title">Habilidades da turma (Adaptação e Flexibilização para o estudante):</p>
            <div class="text-content">${d.habAdapt}</div>

            <p class="subsection-title">Objeto do Conhecimento (BNCC/DCT):</p>
            <div class="text-content">${d.objTurma}</div>

            <p class="subsection-title">Objeto do Conhecimento (Adaptação e Flexibilização para o estudante):</p>
            <div class="text-content">${d.objAdapt}</div>

            <div class="section-title" style="page-break-before: auto;">Objetivos do PEI</div>
            <p class="subsection-title">Objetivos do PEI para o estudante:</p>
            <div class="text-content">${d.objPei}</div>

            <div class="section-title" style="page-break-inside: avoid;">Período e Estratégias Pedagógicas</div>
            <p style="margin: 10px 0; text-align: center;"><strong>Início:</strong> ${d.pInicio} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>Término:</strong> ${d.pTermino}</p>
            <table class="doc-tabela">
                <thead>
                    <tr>
                        <th style="width: 50%;">Ação / Estratégia</th>
                        <th style="width: 25%;">Período/Data</th>
                        <th style="width: 25%;">Responsável</th>
                    </tr>
                </thead>
                <tbody>
                    ${linhasTabela}
                </tbody>
            </table>

            <div class="section-title" style="page-break-inside: avoid;">Recursos Didáticos e Tecnológicos</div>
            ${d.recursos}

            <div class="section-title" style="page-break-inside: avoid;">Avaliação e Acompanhamento</div>
            ${d.avaliacaoFormatada}

            ${d.observacoes ? `
            <div class="section-title" style="page-break-inside: avoid;">Observações Adicionais</div>
            <p style="text-align: justify; padding: 0 10px; font-size: 10.5pt;">${d.observacoes.replace(/\n/g, '<br>')}</p>
            ` : ''}

            <div class="assinaturas">
                <div><div class="linha-ass">Professor(a)</div></div>
                <div><div class="linha-ass">Coordenador(a) / Supervisor(a)</div></div>
            </div>
            <p style="text-align: right; font-size: 8pt; margin-top: 30px; color: #666;">Gerado pelo Sistema PRO Almeida Sardinha em: ${d.dataAtual}</p>
        `;

        document.getElementById('conteudo-pdf').innerHTML = html;
        document.getElementById('app-layout').style.display = 'none';
        document.getElementById('print-view').style.display = 'block';
        window.scrollTo(0,0);
    };

    window.voltarEdicao = function() {
        document.getElementById('print-view').style.display = 'none';
        document.getElementById('app-layout').style.display = 'flex';
    };
