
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
    let perfilUsuario = { nome: "", turmas: [], disciplinas: [], turno: "Vespertino" };
    let paisNuvem = [];
    let autoSaveTimeout = null;
    let hasUnsavedChanges = false; 

    document.getElementById('per_inicio').value = new Date().toISOString().split('T')[0];

    // ==========================================
    // UTILITÁRIOS E UI
    // ==========================================
    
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
        if(el.value.includes(texto)) { 
            window.mostrarToast("⚠️ Já adicionado!"); return; 
        } 
        if(el.value.trim() !== '') el.value += '\n';
        el.value += '• ' + texto;
        window.autoResizeTextarea(el);
        window.triggerAutoSave();
        window.mostrarToast("💡 Inserido!");
    };

    window.inserirEstruturaObjetos = function() {
        let el = document.getElementById('diag_obj');
        let estrutura = "1. [Objeto de Conhecimento Foco 1]\n2. [Objeto de Conhecimento Foco 2]\n3. [Objeto de Conhecimento Foco 3]\n4. [Objeto de Conhecimento Foco 4]";
        if(el.value.includes("1. [Objeto")) return;
        if(el.value.trim() !== '') el.value += '\n\n';
        el.value += "OBJETOS DE CONHECIMENTO PRIORITÁRIOS:\n" + estrutura;
        window.autoResizeTextarea(el);
        window.triggerAutoSave();
        window.mostrarToast("🏗️ Template Adicionado!");
    };

    window.switchView = function(viewId, el) {
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + viewId).classList.add('active');
        if(el) { 
            document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active')); el.classList.add('active'); 
        }
        document.getElementById('action-bar').style.display = (viewId === 'form-pai') ? 'flex' : 'none';
        
        if(viewId === 'dashboard') window.gerarDashboard();
        if(viewId === 'perfil') window.atualizarDOMPerfil();
        if(viewId === 'form-pai') {
            setTimeout(() => { document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx)); }, 100);
        }
    };

    window.toggleTheme = function() { document.body.classList.toggle('dark-mode'); };

    window.mostrarToast = function(msg) { 
        const t = document.getElementById('toast'); 
        t.innerHTML = msg; 
        t.style.display = 'block'; 
        setTimeout(() => { t.style.display = 'none'; }, 3500); 
    };

    window.iniciarOffline = function() {
        document.getElementById('login-overlay').style.display = 'none';
        document.getElementById('app-layout').style.display = 'flex';
        document.getElementById('status-salvamento').style.display = 'flex';
        let cached = localStorage.getItem('offlinePerfil');
        if(cached) perfilUsuario = JSON.parse(cached);
        window.preencherDropdownsPerfil();
        window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]);
        window.carregarListaPAIs();
        window.verificarRascunho();
        window.mostrarToast("⚠️ Modo Offline Ativado");
    };

    // ==========================================
    // AUTENTICAÇÃO
    // ==========================================
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            usuarioAtual = user; 
            document.getElementById('login-overlay').style.display = 'none'; 
            document.getElementById('user-controls').style.display = 'flex'; 
            document.getElementById('app-layout').style.display = 'flex'; 
            document.getElementById('user-email').textContent = user.email;
            await carregarPerfil(); 
            await carregarPAIsNuvem(); 
            window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]); 
            window.verificarRascunho();
        } else {
            usuarioAtual = null; 
            document.getElementById('login-overlay').style.display = 'flex'; 
            document.getElementById('user-controls').style.display = 'none'; 
            document.getElementById('app-layout').style.display = 'none';
        }
    });

    document.getElementById('btn-login').addEventListener('click', () => { 
        let btn = document.getElementById('btn-login');
        btn.textContent = "Carregando...";
        signInWithEmailAndPassword(auth, document.getElementById('login-email').value, document.getElementById('login-senha').value).catch(err => {
            window.mostrarToast("❌ Erro ao logar. Verifique os dados.");
            btn.textContent = "Entrar no Sistema";
        }); 
    });
    
    document.getElementById('btn-logout').addEventListener('click', () => { signOut(auth); });

    // ==========================================
    // PERFIL
    // ==========================================
    async function carregarPerfil() {
        let docSnap = null;
        if(navigator.onLine && usuarioAtual) { try { docSnap = await getDoc(doc(db, "perfis_professores", usuarioAtual.uid)); } catch(e){} }
        if(docSnap && docSnap.exists()) { perfilUsuario = docSnap.data(); localStorage.setItem('offlinePerfil', JSON.stringify(perfilUsuario)); } else { let cached = localStorage.getItem('offlinePerfil'); if(cached) perfilUsuario = JSON.parse(cached); }
        window.preencherDropdownsPerfil();
    }

    window.atualizarDOMPerfil = function() {
        document.getElementById('prof-nome-perfil').value = perfilUsuario.nome || "";
        document.getElementById('prof-matricula-perfil').value = perfilUsuario.matricula || "";
        document.getElementById('prof-turno-perfil').value = perfilUsuario.turno || "Vespertino";
        document.querySelectorAll('#perfil-disciplinas input').forEach(cb => { cb.checked = (perfilUsuario.disciplinas || []).includes(cb.value); });
        document.querySelectorAll('#perfil-turmas input').forEach(cb => { cb.checked = (perfilUsuario.turmas || []).includes(cb.value); });
    };

    window.salvarPerfil = async function() {
        let btn = document.getElementById('btn-salvar-perfil'); btn.innerHTML = "⏳ Salvando..."; btn.disabled = true;
        perfilUsuario.nome = document.getElementById('prof-nome-perfil').value; 
        perfilUsuario.matricula = document.getElementById('prof-matricula-perfil').value; 
        perfilUsuario.turno = document.getElementById('prof-turno-perfil').value;
        perfilUsuario.disciplinas = Array.from(document.querySelectorAll('#perfil-disciplinas input:checked')).map(cb => cb.value); 
        perfilUsuario.turmas = Array.from(document.querySelectorAll('#perfil-turmas input:checked')).map(cb => cb.value);
        localStorage.setItem('offlinePerfil', JSON.stringify(perfilUsuario));
        
        if(navigator.onLine && usuarioAtual) { 
            try { await setDoc(doc(db, "perfis_professores", usuarioAtual.uid), perfilUsuario); window.mostrarToast("✅ Perfil salvo na nuvem!"); } 
            catch(e) { window.mostrarToast("⚠️ Erro nuvem, salvando local."); } 
        } else { window.mostrarToast("💾 Salvo Localmente"); }
        
        window.preencherDropdownsPerfil(); 
        setTimeout(() => { btn.innerHTML = "💾 Salvar Configurações"; btn.disabled = false; }, 800);
    };

    window.preencherDropdownsPerfil = function() {
        let pNome = perfilUsuario.nome ? perfilUsuario.nome.split(' ')[0] : 'Professor(a)';
        document.getElementById('boas-vindas').innerHTML = `Olá, <strong>${pNome}</strong>! 👋`;
        document.getElementById('prof_nome').value = perfilUsuario.nome || "";
        document.getElementById('est_turno').value = perfilUsuario.turno || "Vespertino";
        const selTurma = document.getElementById('est_turma');
        selTurma.innerHTML = '<option value="">Selecione uma de suas turmas...</option>';
        if(perfilUsuario.turmas && perfilUsuario.turmas.length > 0) { perfilUsuario.turmas.forEach(t => selTurma.innerHTML += `<option value="${t}">${t}</option>`); }
        const selComp = document.getElementById('prof_comp');
        selComp.innerHTML = '<option value="">Selecione sua disciplina...</option>';
        if(perfilUsuario.disciplinas && perfilUsuario.disciplinas.length > 0) { perfilUsuario.disciplinas.forEach(c => selComp.innerHTML += `<option value="${c}">${c}</option>`); }
    };

    window.gerarDashboard = function() {
        let offlinePAIs = JSON.parse(localStorage.getItem('offlinePAIs') || '[]');
        document.getElementById('stat-total').textContent = paisNuvem.length; 
        document.getElementById('stat-offline').textContent = offlinePAIs.length;
    };

    // ==========================================
    // RECARREGAMENTO DE MATRIZ INTELIGENTE
    // ==========================================
    window.preencherAreaEMatriz = async function(forcarAtualizacao = false) {
        const comp = document.getElementById('prof_comp').value; 
        if (!comp) {
            if(forcarAtualizacao) window.mostrarToast("⚠️ Selecione um componente primeiro.");
            return;
        }
        
        const mapAreas = {
            "Linguagens e suas Tecnologias": ["LÍNGUA PORTUGUESA E SUAS LITERATURAS", "LÍNGUA PORTUGUESA", "ARTE", "EDUCAÇÃO FÍSICA", "LÍNGUA INGLESA"],
            "Matemática e suas Tecnologias": ["MATEMÁTICA"],
            "Ciências da Natureza e suas Tecnologias": ["FÍSICA", "QUÍMICA", "BIOLOGIA", "CIÊNCIAS"],
            "Ciências Humanas e Sociais Aplicadas": ["HISTÓRIA", "GEOGRAFIA", "FILOSOFIA", "SOCIOLOGIA", "ENSINO RELIGIOSO"]
        };
        let areaEncontrada = "Formação Técnica / Diversificada";
        for (const [area, disciplinas] of Object.entries(mapAreas)) { if (disciplinas.includes(comp.toUpperCase())) { areaEncontrada = area; break; } }
        document.getElementById('prof_area').value = areaEncontrada;

        const diagCompEsp = document.getElementById('diag_comp_esp');
        const diagHab = document.getElementById('diag_hab');
        const diagObj = document.getElementById('diag_obj');
        const tagFalta = "⚠️ Matriz não localizada. Digite manualmente para este aluno.";
        
        const temTextoManual = (diagCompEsp.value.trim() !== '' && !diagCompEsp.value.includes("⚠️"));
        
        if (temTextoManual) {
            if (forcarAtualizacao) {
                if(!confirm("⚠️ ATENÇÃO: Recarregar a matriz apagará as edições manuais que você já fez nestes campos. Deseja continuar e sobrescrever tudo?")) {
                    return; 
                }
            } else {
                return; 
            }
        }

        if(!navigator.onLine || !usuarioAtual) { 
            if(!diagCompEsp.value) diagCompEsp.value = tagFalta;
            if(forcarAtualizacao) window.mostrarToast("⚠️ Modo offline. Matriz não pode ser carregada.");
            return; 
        }
        
        const btnRecarregar = document.getElementById('btn-recarregar-matriz');
        btnRecarregar.classList.add('loading');
        window.mostrarToast("🔄 Buscando Matriz...");
        
        diagCompEsp.value = "Carregando dados da matriz...";
        diagHab.value = "Carregando dados da matriz...";
        diagObj.value = "Carregando dados da matriz...";

        try { 
            const docId = comp.trim().toUpperCase();
            const snap = await getDoc(doc(db, "disciplinas", docId)); 
            
            if (snap.exists()) { 
                const d = snap.data(); 
                const formatField = (val) => { 
                    if (!val) return tagFalta; 
                    if (Array.isArray(val)) return val.length > 0 ? "• " + val.join("\n• ") : tagFalta; 
                    if (typeof val === 'string') return val.trim().length > 0 ? val : tagFalta; 
                    return tagFalta; 
                };

                diagCompEsp.value = formatField(d.competencias_especificas || d.CompetenciasEspecificas);
                diagHab.value = formatField(d.habilidades || d.Habilidades);
                let objConhecimento = formatField(d.objetos_de_conhecimento || d.objetos_conhecimento || d.ObjetosConhecimento);
                let basesTec = formatField(d.bases_tecnologicas || d.BasesTecnologicas);
                
                if (basesTec !== tagFalta) { diagObj.value = "OBJETOS DE CONHECIMENTO:\n" + objConhecimento + "\n\nBASES TECNOLÓGICAS:\n" + basesTec; } 
                else { diagObj.value = objConhecimento; }
                
                window.mostrarToast("✅ Matriz Carregada!");
            } else { 
                diagCompEsp.value = tagFalta; diagHab.value = tagFalta; diagObj.value = tagFalta;
                window.mostrarToast("⚠️ Matriz não encontrada no banco de dados.");
            } 
        } catch (e) { 
            diagCompEsp.value = tagFalta; diagHab.value = tagFalta; diagObj.value = tagFalta;
            window.mostrarToast("❌ Erro ao conectar com a matriz.");
        } finally {
            btnRecarregar.classList.remove('loading');
            window.autoResizeTextarea(diagCompEsp);
            window.autoResizeTextarea(diagHab);
            window.autoResizeTextarea(diagObj);
            window.triggerAutoSave();
        }
    };

    // ==========================================
    // ESTRATÉGIAS
    // ==========================================
    window.adicionarLinhaEstrategia = function(a='', d='', r='') {
        const tbody = document.getElementById('tbody-estrategias');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="acao-input" list="sugestoes_acoes" placeholder="Duplo clique p/ sugestões..." value="${a}" style="width:100%; border: 1px solid var(--border); padding: 12px 14px; border-radius:8px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);" oninput="window.triggerAutoSave()"></td>
            <td><input type="text" class="data-input" placeholder="Ex: Maio/2026" value="${d}" style="width:100%; border: 1px solid var(--border); padding: 12px 14px; border-radius:8px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);" oninput="window.triggerAutoSave()"></td>
            <td><input type="text" class="resp-input" placeholder="Prof. Titular" value="${r}" style="width:100%; border: 1px solid var(--border); padding: 12px 14px; border-radius:8px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);" oninput="window.triggerAutoSave()"></td>
            <td style="text-align: right;"><button class="btn btn-danger no-print" style="padding: 12px 14px; border-radius: 8px;" onclick="window.removerLinhaEstrategia(this)" title="Remover Linha">X</button></td>
        `;
        tbody.appendChild(tr);
    };

    window.removerLinhaEstrategia = function(btn) {
        const tr = btn.closest('tr');
        if(document.querySelectorAll('#tbody-estrategias tr').length > 1) { tr.remove(); window.triggerAutoSave(); } 
        else { alert("O PAI exige pelo menos uma ação/estratégia."); }
    };

    // ==========================================
    // AUTOSAVE E RASCUNHOS
    // ==========================================
    window.triggerAutoSave = function() {
        window.atualizarStatusSalvamento('saving');
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => { 
            if(document.getElementById('est_nome').value || document.getElementById('prof_comp').value) {
                salvarRascunhoLocal(); 
            }
        }, 1500);
    };

    function salvarRascunhoLocal() {
        if(document.getElementById('id_pai_nuvem').value !== '') {
            window.atualizarStatusSalvamento('saved');
            return; 
        }
        let estrategias = [];
        document.querySelectorAll('#tbody-estrategias tr').forEach(row => { 
            estrategias.push({ acao: row.querySelector('.acao-input').value, data: row.querySelector('.data-input').value, resp: row.querySelector('.resp-input').value }); 
        });
        
        let rascunho = {
            campos: {
                est_nome: document.getElementById('est_nome').value, est_turma: document.getElementById('est_turma').value, est_turma_manual: document.getElementById('est_turma_manual').value, est_turno: document.getElementById('est_turno').value, est_resp: document.getElementById('est_resp').value, est_contato: document.getElementById('est_contato').value,
                prof_nome: document.getElementById('prof_nome').value, prof_area: document.getElementById('prof_area').value, prof_comp: document.getElementById('prof_comp').value,
                diag_comp_gerais: document.getElementById('diag_comp_gerais').value, diag_comp_esp: document.getElementById('diag_comp_esp').value, diag_hab: document.getElementById('diag_hab').value, diag_obj: document.getElementById('diag_obj').value,
                per_inicio: document.getElementById('per_inicio').value, per_termino: document.getElementById('per_termino').value,
                recursos_didaticos: document.getElementById('recursos_didaticos').value, avaliacao: document.getElementById('avaliacao').value, observacoes: document.getElementById('observacoes').value
            }, estrategias: estrategias
        };
        localStorage.setItem('sardinha_pai_autosave', JSON.stringify(rascunho));
        window.atualizarStatusSalvamento('saved');
    }

    window.verificarRascunho = function() { if(localStorage.getItem('sardinha_pai_autosave')) { document.getElementById('draft-overlay').style.display = 'flex'; } };
    
    window.descartarRascunho = function() { 
        localStorage.removeItem('sardinha_pai_autosave'); 
        document.getElementById('draft-overlay').style.display = 'none'; 
        window.limparFormulario(true); 
    };
    
    window.restaurarRascunho = function() {
        let r = JSON.parse(localStorage.getItem('sardinha_pai_autosave')); 
        if(!r) return;
        Object.keys(r.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = r.campos[k]; });
        document.getElementById('tbody-estrategias').innerHTML = '';
        if(r.estrategias && r.estrategias.length > 0) { r.estrategias.forEach(e => window.adicionarLinhaEstrategia(e.acao, e.data, e.resp)); } else { window.adicionarLinhaEstrategia(); }
        document.getElementById('draft-overlay').style.display = 'none'; 
        window.switchView('form-pai', document.querySelectorAll('.menu-item')[1]);
        
        if (!document.getElementById('diag_comp_esp').value || document.getElementById('diag_comp_esp').value.includes("⚠️")) {
            window.preencherAreaEMatriz(false);
        }
    };

    window.limparFormulario = function(force=false) {
        if(force || confirm("Deseja apagar todos os dados atuais do formulário?")) {
            document.querySelectorAll('input:not([type=checkbox]), textarea').forEach(el => el.value = '');
            document.getElementById('id_pai_nuvem').value = '';
            document.getElementById('per_inicio').value = new Date().toISOString().split('T')[0];
            document.getElementById('avaliacao').value = "• Instrumentos avaliativos específicos e adaptados.\n• Rendimento escolar registrado em diário de classe.\n• Reuniões com o responsável pelo estudante.\n• Comparação entre desempenho inicial e final (linha de base e resultados).";
            document.getElementById('tbody-estrategias').innerHTML = ''; window.adicionarLinhaEstrategia();
            window.preencherDropdownsPerfil(); 
            localStorage.removeItem('sardinha_pai_autosave');
            document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx));
            hasUnsavedChanges = false;
            document.getElementById('status-salvamento').style.display = 'none';
        }
    };

    // ==========================================
    // INTEGRAÇÃO BANCO DE DADOS
    // ==========================================
    async function carregarPAIsNuvem() {
        if(!navigator.onLine || !usuarioAtual) return;
        try { 
            const snap = await getDocs(query(collection(db, "planos_pai"), where("userId", "==", usuarioAtual.uid))); 
            paisNuvem = []; snap.forEach(doc => { let d = doc.data(); d.id = doc.id; d.isOffline = false; paisNuvem.push(d); }); 
        } catch(e) { console.error(e); }
    }

    window.carregarListaPAIs = async function() { if(navigator.onLine) await carregarPAIsNuvem(); window.filtrarPAIs(); };

    window.filtrarPAIs = function() {
        let termo = document.getElementById('filtro-pais').value.toLowerCase();
        let todos = [...JSON.parse(localStorage.getItem('offlinePAIs') || '[]'), ...paisNuvem];
        const container = document.getElementById('container-pais-salvos');
        let html = [];
        todos.forEach(p => {
            let nomeAluno = p.campos.est_nome || "Aluno Não Identificado"; let comp = p.campos.prof_comp || "Sem Disciplina"; let turma = p.campos.est_turma || p.campos.est_turma_manual || "S/ Turma";
            if((nomeAluno.toLowerCase().includes(termo) || comp.toLowerCase().includes(termo) || turma.toLowerCase().includes(termo))) {
                let badge = p.isOffline ? '<span style="background:var(--danger); color:white; font-size:0.75rem; padding:4px 12px; border-radius:20px; margin-left:10px; font-weight: 700;">Offline</span>' : '';
                html.push(`
                    <div class="card" style="padding:25px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:20px; transition: transform 0.2s;">
                        <div><h3 style="margin:0 0 10px 0; font-size:1.2rem; color: var(--primary); display:flex; align-items:center;">👤 ${nomeAluno} ${badge}</h3><span style="font-size:0.95rem; font-weight:600; color: var(--secondary); background: #e0e7ff; padding: 6px 12px; border-radius: 8px;">${comp} - ${turma}</span></div>
                        <div style="display:flex; gap:12px;"><button class="btn btn-outline" onclick="window.editarPAI('${p.id}', ${p.isOffline?true:false}, true)" title="Cria um novo PAI com as mesmas informações">📑 Clonar</button><button class="btn" style="background:var(--primary); color:#fff;" onclick="window.editarPAI('${p.id}', ${p.isOffline?true:false}, false)">✏️ Editar</button><button class="btn btn-danger" onclick="window.excluirPAI('${p.id}', ${p.isOffline?true:false})">🗑️</button></div>
                    </div>
                `);
            }
        });
        container.innerHTML = html.length > 0 ? html.join('') : "<p style='text-align:center; color: var(--text-muted); padding: 30px; font-size: 1.1rem;'>Nenhum PAI encontrado para sua pesquisa.</p>";
    };

    window.salvarPAIIntegrado = async function() {
        var btn = document.getElementById('btn-salvar'); btn.textContent = "⏳ Salvando..."; btn.disabled = true;
        let estNome = document.getElementById('est_nome').value;
        if (!estNome) { alert("Preencha ao menos o NOME do estudante para salvar!"); btn.textContent = "☁️ Salvar no Sistema"; btn.disabled = false; return; }

        var estrategias = []; document.querySelectorAll('#tbody-estrategias tr').forEach(row => { estrategias.push({ acao: row.querySelector('.acao-input').value, data: row.querySelector('.data-input').value, resp: row.querySelector('.resp-input').value }); });

        var paiId = document.getElementById('id_pai_nuvem').value || 'local_pai_' + Date.now();
        var paiDados = {
            id: paiId, userId: usuarioAtual ? usuarioAtual.uid : 'offline_user',
            campos: {
                est_nome: document.getElementById('est_nome').value, est_turma: document.getElementById('est_turma').value, est_turma_manual: document.getElementById('est_turma_manual').value, est_turno: document.getElementById('est_turno').value, est_resp: document.getElementById('est_resp').value, est_contato: document.getElementById('est_contato').value,
                prof_nome: document.getElementById('prof_nome').value, prof_area: document.getElementById('prof_area').value, prof_comp: document.getElementById('prof_comp').value,
                diag_comp_gerais: document.getElementById('diag_comp_gerais').value, diag_comp_esp: document.getElementById('diag_comp_esp').value, diag_hab: document.getElementById('diag_hab').value, diag_obj: document.getElementById('diag_obj').value,
                per_inicio: document.getElementById('per_inicio').value, per_termino: document.getElementById('per_termino').value,
                recursos_didaticos: document.getElementById('recursos_didaticos').value, avaliacao: document.getElementById('avaliacao').value, observacoes: document.getElementById('observacoes').value
            }, estrategias: estrategias
        };

        if(navigator.onLine && usuarioAtual) {
            try { 
                if(paiId.startsWith('local_')) { delete paiDados.id; paiDados.dataAtualizacao = serverTimestamp(); const docRef = await addDoc(collection(db, "planos_pai"), paiDados); document.getElementById('id_pai_nuvem').value = docRef.id; } 
                else { paiDados.dataAtualizacao = serverTimestamp(); await updateDoc(doc(db, "planos_pai", paiId), paiDados); } 
                window.mostrarToast("☁️ PAI salvo na nuvem!"); localStorage.removeItem('sardinha_pai_autosave'); window.atualizarStatusSalvamento('cloud'); await carregarPAIsNuvem(); 
            } catch(e) { salvarPAIOffline(paiDados); }
        } else { salvarPAIOffline(paiDados); }
        btn.textContent = "☁️ Salvar no Sistema"; btn.disabled = false;
    };

    function salvarPAIOffline(paiDados) { 
        paiDados.isOffline = true; let offlinePAIs = JSON.parse(localStorage.getItem('offlinePAIs') || '[]'); let index = offlinePAIs.findIndex(p => p.id === paiDados.id); 
        if(index >= 0) offlinePAIs[index] = paiDados; else offlinePAIs.push(paiDados); 
        localStorage.setItem('offlinePAIs', JSON.stringify(offlinePAIs)); localStorage.removeItem('sardinha_pai_autosave'); 
        window.atualizarStatusSalvamento('cloud'); window.mostrarToast("💾 PAI Salvo Localmente."); 
    }

    window.editarPAI = function(id, isOffline, isClone = false) {
        let pai = isOffline ? JSON.parse(localStorage.getItem('offlinePAIs') || '[]').find(p => p.id === id) : paisNuvem.find(p => p.id === id); if(!pai) return;
        document.getElementById('id_pai_nuvem').value = isClone ? '' : id; 
        Object.keys(pai.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = pai.campos[k]; });
        document.getElementById('tbody-estrategias').innerHTML = ''; 
        if(pai.estrategias && pai.estrategias.length > 0) { pai.estrategias.forEach(e => window.adicionarLinhaEstrategia(e.acao, e.data, e.resp)); } else { window.adicionarLinhaEstrategia(); }
        if(isClone) { document.getElementById('est_nome').value = ""; window.mostrarToast("📑 PAI Clonado! Adicione o nome do novo aluno."); hasUnsavedChanges = true;}
        window.switchView('form-pai', document.querySelectorAll('.menu-item')[1]); window.scrollTo(0,0);
        document.querySelectorAll('.auto-resize').forEach(tx => window.autoResizeTextarea(tx));
    };

    window.excluirPAI = async function(id, isOffline) {
        if(!confirm("⚠️ Tem certeza que deseja apagar este PAI permanentemente?")) return;
        if(isOffline) { let offlinePAIs = JSON.parse(localStorage.getItem('offlinePAIs') || '[]').filter(p => p.id !== id); localStorage.setItem('offlinePAIs', JSON.stringify(offlinePAIs)); window.carregarListaPAIs(); } 
        else { if(!navigator.onLine || !usuarioAtual) return; await deleteDoc(doc(db, "planos_pai", id)); if(document.getElementById('id_pai_nuvem').value===id) document.getElementById('id_pai_nuvem').value=''; await carregarPAIsNuvem(); window.carregarListaPAIs(); }
    };

    // ==========================================
    // GERAÇÃO DE PDF
    // ==========================================
    function formatarData(dataStr) { if(!dataStr) return "___/___/_____"; const partes = dataStr.split('-'); if(partes.length !== 3) return dataStr; return `${partes[2]}/${partes[1]}/${partes[0]}`; }
    function formatarLista(texto) { if(!texto || !texto.trim()) return "___________________________________________________________________"; const linhas = texto.split('\n'); let html = '<ul class="lista-formatada">'; linhas.forEach(linha => { let limpo = linha.trim(); if(limpo) { if(limpo.startsWith('•') || limpo.startsWith('-')) limpo = limpo.substring(1).trim(); html += `<li>${limpo}</li>`; } }); html += '</ul>'; return html; }

    window.gerarDocumento = function() {
        const estNome = document.getElementById('est_nome').value || "__________________________________________";
        let estTurma = document.getElementById('est_turma').value; if(!estTurma) estTurma = document.getElementById('est_turma_manual').value || "__________________________________________";
        const estTurno = document.getElementById('est_turno').value;
        const estResp = document.getElementById('est_resp').value || "__________________________________________";
        const estContato = document.getElementById('est_contato').value || "__________________________________________";
        const profNome = document.getElementById('prof_nome').value || "__________________________________________";
        const profArea = document.getElementById('prof_area').value || "__________________________________________";
        const profComp = document.getElementById('prof_comp').value || "__________________________________________";
        const cGerais = formatarLista(document.getElementById('diag_comp_gerais').value);
        const cEsp = formatarLista(document.getElementById('diag_comp_esp').value);
        const hab = formatarLista(document.getElementById('diag_hab').value);
        const obj = formatarLista(document.getElementById('diag_obj').value);
        const pInicio = formatarData(document.getElementById('per_inicio').value);
        const pTermino = formatarData(document.getElementById('per_termino').value);

        let linhasTabela = "";
        document.querySelectorAll('#tbody-estrategias tr').forEach(tr => {
            let acao = tr.querySelector('.acao-input').value.trim() || " "; let data = tr.querySelector('.data-input').value.trim() || " "; let resp = tr.querySelector('.resp-input').value.trim() || " ";
            if(acao !== " " || data !== " " || resp !== " ") { linhasTabela += `<tr><td>${acao.replace(/\n/g, '<br>')}</td><td style="text-align:center;">${data}</td><td style="text-align:center;">${resp}</td></tr>`; }
        });
        if(linhasTabela === "") { for(let i=0; i<3; i++) linhasTabela += `<tr><td><br><br></td><td></td><td></td></tr>`; }

        const recursos = formatarLista(document.getElementById('recursos_didaticos').value);
        const avaliacao = formatarLista(document.getElementById('avaliacao').value);
        const observacoes = document.getElementById('observacoes').value.trim();
        let dataHoje = new Date().toLocaleDateString('pt-BR');

        const pdfHTML = `
            <div class="doc-header secao-evitar-quebra">
                <img src="https://www.to.gov.br/assets/images/brasao.png" class="doc-logo" onerror="this.style.display='none'">
                <div class="doc-header-text">
                    <h2>SUPERINTENDÊNCIA REGIONAL DE EDUCAÇÃO DE PEDRO AFONSO</h2>
                    <h2>ESCOLA ESTADUAL ALMEIDA SARDINHA</h2>
                    <h3>PLANO PEDAGÓGICO DE ATENDIMENTO INDIVIDUALIZADO (PAI)</h3>
                    <p>Módulo de Recomposição de Aprendizagem</p>
                </div>
            </div>

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">1. Identificação do Estudante</div>
                <div class="info-box">
                    <div class="info-grid">
                        <p class="info-item" style="grid-column: span 2;"><strong>Estudante:</strong> ${estNome}</p>
                        <p class="info-item"><strong>Turma/Série:</strong> ${estTurma}</p>
                        <p class="info-item"><strong>Turno:</strong> ${estTurno}</p>
                        <p class="info-item"><strong>Responsável:</strong> ${estResp}</p>
                        <p class="info-item"><strong>Contato:</strong> ${estContato}</p>
                    </div>
                </div>
            </div>

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">2. Identificação do Docente</div>
                <div class="info-box">
                    <div class="info-grid">
                        <p class="info-item" style="grid-column: span 2;"><strong>Professor(a):</strong> ${profNome}</p>
                        <p class="info-item"><strong>Área de Conhecimento:</strong> ${profArea}</p>
                        <p class="info-item"><strong>Componente Curricular:</strong> ${profComp}</p>
                    </div>
                </div>
            </div>

            <div class="secao">
                <div class="secao-titulo">3. Diagnóstico e Foco Pedagógico</div>
                <div class="texto-conteudo">
                    <p style="font-weight: bold; margin: 10px 0 5px 0;">3.1 – Competências Gerais:</p>
                    ${cGerais}
                    <p style="font-weight: bold; margin: 15px 0 5px 0;">3.2 – Dificuldades e Defasagens Observadas:</p>
                    ${cEsp}
                    <p style="font-weight: bold; margin: 15px 0 5px 0;">3.3 – Habilidades Foco (BNCC):</p>
                    ${hab}
                    <p style="font-weight: bold; margin: 15px 0 5px 0;">3.4 – Objetos de Conhecimento Prioritários:</p>
                    ${obj}
                </div>
            </div>

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">4. Cronograma de Execução</div>
                <p style="margin: 10px 0; text-align: center; font-size: 12pt;">
                    <strong>Data de Início:</strong> ${pInicio} &nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp; <strong>Previsão de Término:</strong> ${pTermino}
                </p>
            </div>

            <div class="secao">
                <div class="secao-titulo">5. Ações e Estratégias Metodológicas</div>
                <table class="doc-tabela">
                    <thead>
                        <tr><th style="width: 50%;">Ação Pedagógica / Estratégia</th><th style="width: 25%;">Período / Mês</th><th style="width: 25%;">Responsável</th></tr>
                    </thead>
                    <tbody>${linhasTabela}</tbody>
                </table>
            </div>

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">6. Recursos Didáticos e Tecnológicos</div>
                <div class="texto-conteudo">${recursos}</div>
            </div>

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">7. Avaliação e Monitoramento</div>
                <div class="texto-conteudo">${avaliacao}</div>
            </div>

            ${observacoes ? `<div class="secao secao-evitar-quebra"><div class="secao-titulo">8. Observações Complementares</div><p class="texto-conteudo">${observacoes.replace(/\n/g, '<br>')}</p></div>` : ''}

            <div class="secao secao-evitar-quebra">
                <div class="secao-titulo">9. Assinaturas e Validação</div>
                <div class="assinaturas-grid">
                    <div><div class="assinatura-linha">Professor(a)<br><span>Docente Responsável</span></div></div>
                    <div><div class="assinatura-linha">Coordenador(a) Pedagógico(a)<br><span>Supervisão Escolar</span></div></div>
                    <div><div class="assinatura-linha">Orientação Educacional / Equipe Multi<br><span>Acompanhamento Especializado</span></div></div>
                    <div><div class="assinatura-linha">Direção Escolar<br><span>Gestão</span></div></div>
                </div>
            </div>
            
            <div class="footer-pdf">Documento gerado digitalmente via Sistema PRO Almeida Sardinha em ${dataHoje}.</div>
        `;

        document.getElementById('conteudo-pdf').innerHTML = pdfHTML;
        document.getElementById('app-layout').style.display = 'none';
        document.getElementById('print-view').style.display = 'block';
        window.scrollTo(0,0);
    }

    window.voltarEdicao = function() {
        document.getElementById('print-view').style.display = 'none';
        document.getElementById('app-layout').style.display = 'flex';
    }
