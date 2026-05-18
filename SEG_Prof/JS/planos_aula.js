
    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
    import { getFirestore, collection, addDoc, getDocs, doc, setDoc, getDoc, query, where, deleteDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
    import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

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
    let perfilUsuario = { nome: "", matricula: "", turno: "Vespertino", disciplinas: [], turmas: [] };
    let planosNuvem = [];
    let autoSaveTimeout = null;

    
    window.onload = function() {
        const dataOp = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('data-hoje').textContent = new Date().toLocaleDateString('pt-BR', dataOp);
        document.getElementById('dash-mes').value = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
        document.getElementById('referencias').value = window.textoReferenciasPadrao;
    };

    window.restaurarReferencias = function() {
        document.getElementById('referencias').value = window.textoReferenciasPadrao;
    };

    window.iniciarOffline = function() {
        document.getElementById('login-overlay').style.display = 'none';
        document.getElementById('app-layout').style.display = 'flex';
        let cached = localStorage.getItem('offlinePerfil');
        if(cached) perfilUsuario = JSON.parse(cached);
        window.atualizarDOMPerfil();
        window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]);
        window.gerarDashboard();
        window.carregarListaPlanos();
        window.verificarRascunho();
        window.mostrarToast("⚠️ Modo Offline Ativado");
    };

    window.switchView = function(viewId, el) {
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + viewId).classList.add('active');
        
        if(el) { document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active')); el.classList.add('active'); }
        document.getElementById('action-bar').style.display = (viewId === 'form-plano') ? 'flex' : 'none';
        
        if(viewId === 'dashboard') window.gerarDashboard();
        if(viewId === 'form-plano') { window.calcularProgresso(); window.atualizarContadorAulas(); }
        if(viewId === 'perfil') window.atualizarDOMPerfil();
    };

    window.atualizarDOMPerfil = function() {
        document.getElementById('prof-nome-perfil').value = perfilUsuario.nome || "";
        document.getElementById('prof-matricula-perfil').value = perfilUsuario.matricula || "";
        document.getElementById('prof-turno-perfil').value = perfilUsuario.turno || "Vespertino";
        document.querySelectorAll('#perfil-disciplinas input').forEach(cb => { cb.checked = (perfilUsuario.disciplinas || []).includes(cb.value); });
        document.querySelectorAll('#perfil-turmas input').forEach(cb => { cb.checked = (perfilUsuario.turmas || []).includes(cb.value); });
        let pNome = perfilUsuario.nome ? perfilUsuario.nome.split(' ')[0] : 'Professor(a)';
        document.getElementById('boas-vindas').innerHTML = `Olá, <strong>${pNome}</strong>! 👋`;
    };

    window.toggleTheme = function() { document.body.classList.toggle('dark-mode'); };
    window.mostrarToast = function(msg) { const t = document.getElementById('toast'); t.innerHTML = msg; t.style.display = 'block'; setTimeout(() => { t.style.display = 'none'; }, 3500); };

    window.atualizarContadorAulas = function() { document.getElementById('contador-aulas').textContent = document.querySelectorAll('#aulas-container .dynamic-row').length; };

    window.calcularProgresso = function() {
        const fields = ['turma', 'componente', 'mes_referencia', 'comp_especificas', 'habilidades', 'objetos_conhecimento', 'metodologia_geral'];
        let filled = 0;
        fields.forEach(id => { let el = document.getElementById(id); if(el && el.value.trim().length > 2 && !el.value.includes('⚠️')) filled++; });
        let hasAula = false; document.querySelectorAll('#aulas-container .item-desc').forEach(d => { if(d.value.trim() !== '') hasAula = true; }); if(hasAula) filled++;
        let percent = Math.round((filled / (fields.length + 1)) * 100);
        document.getElementById('progress-bar').style.width = percent + '%'; document.getElementById('progress-percent').textContent = percent + '%';
        document.getElementById('progress-bar').style.backgroundColor = percent === 100 ? 'var(--success)' : 'var(--secondary)';
    };

    window.triggerAutoSave = function() {
        window.calcularProgresso(); window.atualizarContadorAulas();
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => { if(document.getElementById('turma').value && document.getElementById('componente').value) salvarRascunhoLocal(); }, 1500);
    };

    function salvarRascunhoLocal() {
        if(document.getElementById('id_plano_nuvem').value !== '') return; 
        var compGerais = []; document.querySelectorAll('input[name="comp_geral"]').forEach((cb, idx) => { compGerais[idx] = cb.checked; });
        var aulas = [];
        document.querySelectorAll('#aulas-container .dynamic-row').forEach(row => {
            aulas.push({ data: row.querySelector('.item-data').value, horario: row.querySelector('.item-horario').value, desc: row.querySelector('.item-desc').value, tipo: row.querySelector('.item-tipo-aula').value });
        });
        var rascunho = {
            campos: {
                turma: document.getElementById('turma').value, 
                componente: document.getElementById('componente').value, 
                tipo_plano: document.getElementById('tipo_plano').value, 
                mes_referencia: document.getElementById('mes_referencia').value, 
                comp_especificas: document.getElementById('comp_especificas').value, 
                unidade_tematica: document.getElementById('unidade_tematica').value, 
                habilidades: document.getElementById('habilidades').value, 
                objetos_conhecimento: document.getElementById('objetos_conhecimento').value, 
                metodologia_geral: document.getElementById('metodologia_geral').value, 
                recursos: (document.getElementById('recursos')?.value || ""), 
                avaliacao_geral: document.getElementById('avaliacao_geral').value, 
                referencias: document.getElementById('referencias').value, 
                habilidades_saeto: document.getElementById('habilidades_saeto').value,
                observacoes: document.getElementById('observacoes').value
            }, compGerais: compGerais, aulas: aulas
        };
        localStorage.setItem('sardinha_autosave', JSON.stringify(rascunho));
    }

    window.verificarRascunho = function() { if(localStorage.getItem('sardinha_autosave')) document.getElementById('draft-overlay').style.display = 'flex'; };
    window.descartarRascunho = function() { localStorage.removeItem('sardinha_autosave'); document.getElementById('draft-overlay').style.display = 'none'; window.limparFormulario(true); };
    
    window.restaurarRascunho = function() {
        let r = JSON.parse(localStorage.getItem('sardinha_autosave')); if(!r) return;
        document.getElementById('turma').value = r.campos.turma; window.atualizarDisciplinas(); 
        setTimeout(() => { 
            document.getElementById('componente').value = r.campos.componente; 
            window.validarTipoPlano(); 
        }, 100);
        Object.keys(r.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = r.campos[k]; });
        document.querySelectorAll('input[name="comp_geral"]').forEach((cb, i) => { cb.checked = r.compGerais[i]; });
        document.getElementById('aulas-container').innerHTML = '';
        if(r.aulas && r.aulas.length > 0) r.aulas.forEach(a => window.adicionarAula(a.data, a.horario, a.desc, a.tipo)); else window.adicionarAula();
        document.getElementById('draft-overlay').style.display = 'none'; window.calcularProgresso(); switchView('form-plano', document.querySelectorAll('.menu-item')[1]);
    };

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            usuarioAtual = user; document.getElementById('login-overlay').style.display = 'none'; document.getElementById('user-controls').style.display = 'flex'; document.getElementById('app-layout').style.display = 'flex'; document.getElementById('user-email').textContent = user.email;
            await carregarPerfil(); await carregarPlanosNuvem(); window.switchView('dashboard', document.querySelectorAll('.menu-item')[0]); window.verificarRascunho();
        } else {
            usuarioAtual = null; document.getElementById('login-overlay').style.display = 'flex'; document.getElementById('user-controls').style.display = 'none'; document.getElementById('app-layout').style.display = 'none';
        }
    });

    document.getElementById('btn-login').addEventListener('click', () => { signInWithEmailAndPassword(auth, document.getElementById('login-email').value, document.getElementById('login-senha').value).catch(err => window.mostrarToast("❌ Erro ao logar")); });
    document.getElementById('btn-logout').addEventListener('click', () => { signOut(auth); });

    async function carregarPerfil() {
        let docSnap = null;
        if(navigator.onLine && usuarioAtual) { 
            try { docSnap = await getDoc(doc(db, "perfis_professores", usuarioAtual.uid)); } catch(e){} 
        }
        if(docSnap && docSnap.exists()) { 
            perfilUsuario = docSnap.data(); 
            localStorage.setItem('offlinePerfil', JSON.stringify(perfilUsuario)); 
        } else { 
            let cached = localStorage.getItem('offlinePerfil'); 
            if(cached) perfilUsuario = JSON.parse(cached); 
        }
        window.atualizarDOMPerfil();
    }

    window.salvarPerfil = async function() {
        let btn = document.getElementById('btn-salvar-perfil');
        btn.innerHTML = "⏳ Salvando..."; 
        btn.disabled = true;

        perfilUsuario.nome = document.getElementById('prof-nome-perfil').value; 
        perfilUsuario.matricula = document.getElementById('prof-matricula-perfil').value; 
        perfilUsuario.turno = document.getElementById('prof-turno-perfil').value;
        perfilUsuario.disciplinas = Array.from(document.querySelectorAll('#perfil-disciplinas input:checked')).map(cb => cb.value); 
        perfilUsuario.turmas = Array.from(document.querySelectorAll('#perfil-turmas input:checked')).map(cb => cb.value);
        localStorage.setItem('offlinePerfil', JSON.stringify(perfilUsuario));
        
        if(navigator.onLine && usuarioAtual) { 
            try { 
                await setDoc(doc(db, "perfis_professores", usuarioAtual.uid), perfilUsuario); 
                window.mostrarToast("✅ Perfil salvo na nuvem!"); 
            } catch(e){ window.mostrarToast("⚠️ Salvo localmente (Erro nuvem)"); } 
        } else {
            window.mostrarToast("💾 Salvo Localmente (Modo Offline)");
        }
        
        document.getElementById('boas-vindas').innerHTML = `Olá, <strong>${perfilUsuario.nome.split(' ')[0]}</strong>! 👋`; 
        window.gerarDashboard();

        setTimeout(() => { btn.innerHTML = "💾 Salvar Configurações"; btn.disabled = false; }, 800);
    };

    window.gerarDashboard = function() {
        let offlinePlans = JSON.parse(localStorage.getItem('offlineSardinhaPlans') || '[]');
        document.getElementById('stat-total').textContent = planosNuvem.length; document.getElementById('stat-offline').textContent = offlinePlans.length;
        document.getElementById('stat-turmas').textContent = perfilUsuario.turmas ? perfilUsuario.turmas.length : 0; document.getElementById('stat-disciplinas').textContent = perfilUsuario.disciplinas ? perfilUsuario.disciplinas.length : 0;

        const lista = document.getElementById('lista-pendencias'); lista.innerHTML = "";
        const targetMes = document.getElementById('dash-mes').value; if(!targetMes) return;

        if(!perfilUsuario.turmas || perfilUsuario.turmas.length === 0) { lista.innerHTML = "<p>Vá em 'Perfil' e configure suas disciplinas/turmas.</p>"; return; }

        let html = [];
        perfilUsuario.turmas.forEach(turma => {
            let turmaTemItem = false; let htmlTurma = `<div class="turma-group-title">🎓 Turma: ${turma}</div>`;
            perfilUsuario.disciplinas.forEach(disc => {
                if(!disciplinasPorTurma[turma] || !disciplinasPorTurma[turma].includes(disc)) return;
                let p = planosNuvem.find(p => p.campos.turma === turma && p.campos.componente === disc && p.campos.mes_referencia === targetMes) || offlinePlans.find(p => p.campos.turma === turma && p.campos.componente === disc && p.campos.mes_referencia === targetMes);
                turmaTemItem = true;
                if(p) htmlTurma += `<div class="done-plan"><span>✅ <strong>Salvo:</strong> ${disc} (${p.campos.tipo_plano||'Mensal'})</span><button class="btn btn-outline" onclick="window.editarPlanoId('${p.id}', ${p.isOffline?true:false})">Abrir</button></div>`;
                else htmlTurma += `<div class="missing-plan"><span>⚠️ <strong>Pendente:</strong> ${disc}</span><button class="btn btn-danger" onclick="window.criarPlanoRapido('${turma}', '${disc}', '${targetMes}')">Criar</button></div>`;
            });
            if(turmaTemItem) html.push(htmlTurma);
        });
        lista.innerHTML = html.length > 0 ? html.join('') : "<p>Nenhuma disciplina exigida para as turmas marcadas.</p>";

        // Preencher Últimos Planos Editados
        const listaRecentes = document.getElementById('lista-recentes');
        let todosPlanos = [...offlinePlans, ...planosNuvem];
        
        todosPlanos.sort((a,b) => {
            let idA = a.id.includes('_') ? parseInt(a.id.split('_')[1]) : 0;
            let idB = b.id.includes('_') ? parseInt(b.id.split('_')[1]) : 0;
            return idB - idA;
        });

        let recentesHtml = "";
        let limit = Math.min(todosPlanos.length, 5);
        for(let i = 0; i < limit; i++) {
            let p = todosPlanos[i];
            recentesHtml += `<div class="recent-item" onclick="window.editarPlanoId('${p.id}', ${p.isOffline?true:false})" style="cursor:pointer;">
                <h4>${p.campos.componente}</h4>
                <p>Turma: ${p.campos.turma} | Ref: ${p.campos.mes_referencia || 'S/D'}</p>
            </div>`;
        }
        listaRecentes.innerHTML = limit > 0 ? recentesHtml : "<p style='color: var(--text-muted); font-size: 14px; text-align: center; margin-top: 20px;'>Nenhum plano recente.</p>";
    };

    window.criarPlanoRapido = function(turma, disc, mes) {
        window.limparFormulario(true); document.getElementById('turma').value = turma; window.atualizarDisciplinas();
        setTimeout(() => { document.getElementById('componente').value = disc; window.validarTipoPlano(); document.getElementById('mes_referencia').value = mes; window.preencherDadosCurriculares(); switchView('form-plano', document.querySelectorAll('.menu-item')[1]); }, 100);
    };

    window.validarTipoPlano = function() {
        const comp = document.getElementById('componente').value;
        const optCurso = document.getElementById('opt-plano-curso');
        const tipoPlanoSelect = document.getElementById('tipo_plano');
        
        if (materiasTecnicas.includes(comp)) { optCurso.disabled = false; } 
        else {
            optCurso.disabled = true;
            if(tipoPlanoSelect.value === "Plano de Curso") { tipoPlanoSelect.value = "Plano Mensal"; }
        }
    };

    async function carregarPlanosNuvem() {
        if(!navigator.onLine || !usuarioAtual) return;
        try { const snap = await getDocs(query(collection(db, "planos_aulas"), where("userId", "==", usuarioAtual.uid))); planosNuvem = []; snap.forEach(doc => { let d = doc.data(); d.id = doc.id; d.isOffline = false; planosNuvem.push(d); }); } catch(e) {}
    }

    window.carregarListaPlanos = async function() { if(navigator.onLine) await carregarPlanosNuvem(); window.filtrarPlanos(); };

    window.filtrarPlanos = function() {
        let termo = document.getElementById('filtro-planos').value.toLowerCase();
        let todos = [...JSON.parse(localStorage.getItem('offlineSardinhaPlans') || '[]'), ...planosNuvem];
        const container = document.getElementById('container-planos-salvos');
        let html = [];
        todos.forEach(p => {
            if((p.nome.toLowerCase().includes(termo) || p.campos.componente.toLowerCase().includes(termo) || p.campos.turma.toLowerCase().includes(termo) || (p.campos.mes_referencia||'').toLowerCase().includes(termo))) {
                let badge = p.isOffline ? '<span style="background:var(--danger); color:white; font-size:11px; padding:2px 8px; border-radius:20px; margin-left:10px;">Offline</span>' : '';
                let t_plano = p.campos.tipo_plano ? `<span style="background:var(--secondary); color:white; font-size:11px; padding:2px 8px; border-radius:20px; margin-left:5px;">${p.campos.tipo_plano}</span>` : '';
                html.push(`<div class="card" style="padding:20px; margin-bottom:15px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div><h3 style="margin:0 0 5px 0; font-size:16px;">${p.nome} ${t_plano} ${badge}</h3><span style="font-size:13px; color:var(--text-muted);">${p.campos.componente} - ${p.campos.turma} (${p.campos.mes_referencia || 'N/A'})</span></div>
                    <div style="display:flex; gap:8px;"><button class="btn btn-outline" onclick="window.editarPlanoId('${p.id}', ${p.isOffline?true:false}, true)">📑 Clonar</button><button class="btn" style="background:#0f172a; color:#fff;" onclick="window.editarPlanoId('${p.id}', ${p.isOffline?true:false}, false)">✏️ Editar</button><button class="btn btn-danger" onclick="window.excluirPlano('${p.id}', ${p.isOffline?true:false})">🗑️</button></div>
                </div>`);
            }
        });
        container.innerHTML = html.length > 0 ? html.join('') : "<p style='text-align:center;'>Nenhum plano encontrado.</p>";
    };

    window.salvarPlanoIntegrado = async function() {
        var btn = document.getElementById('btn-salvar'); btn.textContent = "⏳ Salvando..."; btn.disabled = true;
        var comp = document.getElementById('componente').value || "Sem Disciplina"; var mesRaw = document.getElementById('mes_referencia').value;
        var nomePlano = prompt("Identificação do Plano:", comp + " - " + (mesRaw ? mesRaw.split('-').reverse().join('/') : "Sem Data"));
        if (!nomePlano) { btn.textContent = "☁️ Salvar na Nuvem"; btn.disabled = false; return; }

        var compGerais = []; document.querySelectorAll('input[name="comp_geral"]').forEach((cb, idx) => { compGerais[idx] = cb.checked; });
        var aulas = []; document.querySelectorAll('#aulas-container .dynamic-row').forEach(row => { aulas.push({ data: row.querySelector('.item-data').value, horario: row.querySelector('.item-horario').value, desc: row.querySelector('.item-desc').value, tipo: row.querySelector('.item-tipo-aula').value }); });

        var planoId = document.getElementById('id_plano_nuvem').value || 'local_' + Date.now();
        var planoDados = {
            id: planoId, userId: usuarioAtual ? usuarioAtual.uid : 'offline_user', nome: nomePlano,
            campos: {
                professor: perfilUsuario.nome || "", turma: document.getElementById('turma').value, componente: document.getElementById('componente').value, tipo_plano: document.getElementById('tipo_plano').value, mes_referencia: document.getElementById('mes_referencia').value, 
                comp_especificas: document.getElementById('comp_especificas').value, unidade_tematica: document.getElementById('unidade_tematica').value, habilidades: document.getElementById('habilidades').value, objetos_conhecimento: document.getElementById('objetos_conhecimento').value, metodologia_geral: document.getElementById('metodologia_geral').value, recursos: (document.getElementById('recursos')?.value || ""), avaliacao_geral: document.getElementById('avaliacao_geral').value, referencias: document.getElementById('referencias').value, habilidades_saeto: document.getElementById('habilidades_saeto').value, observacoes: document.getElementById('observacoes').value
            }, compGerais: compGerais, aulas: aulas
        };

        if(navigator.onLine && usuarioAtual) {
            try { if(planoId.startsWith('local_')) { delete planoDados.id; planoDados.dataAtualizacao = serverTimestamp(); const docRef = await addDoc(collection(db, "planos_aulas"), planoDados); document.getElementById('id_plano_nuvem').value = docRef.id; } else { planoDados.dataAtualizacao = serverTimestamp(); await updateDoc(doc(db, "planos_aulas", planoId), planoDados); } window.mostrarToast("☁️ Salvo na nuvem!"); localStorage.removeItem('sardinha_autosave'); await carregarPlanosNuvem(); } catch(e) { salvarOffline(planoDados); }
        } else { salvarOffline(planoDados); }
        btn.textContent = "☁️ Salvar na Nuvem"; btn.disabled = false;
    };

    function salvarOffline(planoDados) { planoDados.isOffline = true; let offlinePlans = JSON.parse(localStorage.getItem('offlineSardinhaPlans') || '[]'); let index = offlinePlans.findIndex(p => p.id === planoDados.id); if(index >= 0) offlinePlans[index] = planoDados; else offlinePlans.push(planoDados); localStorage.setItem('offlineSardinhaPlans', JSON.stringify(offlinePlans)); localStorage.removeItem('sardinha_autosave'); window.mostrarToast("💾 Salvo Local."); }

    window.editarPlanoId = function(id, isOffline, isClone = false) {
        let plano = isOffline ? JSON.parse(localStorage.getItem('offlineSardinhaPlans') || '[]').find(p => p.id === id) : planosNuvem.find(p => p.id === id); if(!plano) return;
        document.getElementById('id_plano_nuvem').value = isClone ? '' : id; 
        document.getElementById('turma').value = plano.campos.turma; window.atualizarDisciplinas();
        setTimeout(() => { document.getElementById('componente').value = plano.campos.componente; window.validarTipoPlano(); }, 100);
        Object.keys(plano.campos).forEach(k => { if(document.getElementById(k)) document.getElementById(k).value = plano.campos[k]; });
        document.querySelectorAll('input[name="comp_geral"]').forEach((cb, i) => { cb.checked = plano.compGerais[i]; });
        document.getElementById('aulas-container').innerHTML = ''; if(plano.aulas && plano.aulas.length > 0) { plano.aulas.forEach(a => window.adicionarAula(a.data, a.horario, a.desc, a.tipo)); } else { window.adicionarAula(); }
        if(isClone) { document.getElementById('mes_referencia').value = ""; window.mostrarToast("📑 Plano Clonado!"); }
        window.calcularProgresso(); switchView('form-plano', document.querySelectorAll('.menu-item')[1]); window.scrollTo(0,0);
    };

    window.excluirPlano = async function(id, isOffline) {
        if(!confirm("⚠️ Apagar permanente?")) return;
        if(isOffline) { let offlinePlans = JSON.parse(localStorage.getItem('offlineSardinhaPlans') || '[]').filter(p => p.id !== id); localStorage.setItem('offlineSardinhaPlans', JSON.stringify(offlinePlans)); window.carregarListaPlanos(); } 
        else { if(!navigator.onLine || !usuarioAtual) return; await deleteDoc(doc(db, "planos_aulas", id)); if(document.getElementById('id_plano_nuvem').value===id) document.getElementById('id_plano_nuvem').value=''; await carregarPlanosNuvem(); window.carregarListaPlanos(); }
    };

    window.atualizarDisciplinas = function() { const t = document.getElementById('turma').value; const c = document.getElementById('componente'); c.innerHTML = '<option value="">Selecione...</option>'; if(disciplinasPorTurma[t]) { c.disabled = false; disciplinasPorTurma[t].forEach(d => c.innerHTML += `<option value="${d}">${d}</option>`); } else c.disabled = true; };

    window.preencherDadosCurriculares = async function() {
        const comp = document.getElementById('componente').value; 
        if (!comp) return;
        
        const tagFalta = "⚠️ Dados não localizados na matriz. Digite manualmente.";
        
        if(!navigator.onLine || !usuarioAtual) { 
            document.getElementById('comp_especificas').value = tagFalta; 
            return; 
        }
        
        try { 
            const snap = await getDoc(doc(db, "disciplinas", comp.trim().toUpperCase())); 
            if (snap.exists()) { 
                const d = snap.data(); 
                
                const formatField = (val) => {
                    if (!val) return tagFalta;
                    if (Array.isArray(val)) return val.length > 0 ? "• " + val.join("\n• ") : tagFalta;
                    if (typeof val === 'string') return val.trim().length > 0 ? val : tagFalta;
                    return tagFalta;
                };

                document.getElementById('comp_especificas').value = formatField(d.competencias_especificas || d.CompetenciasEspecificas);
                document.getElementById('unidade_tematica').value = formatField(d.unidade_tematica_campos_de_atuacao || d.unidade_tematica || d.UnidadeTematica);
                document.getElementById('habilidades').value = formatField(d.habilidades || d.Habilidades);
                
                let objConhecimento = formatField(d.objetos_de_conhecimento || d.objetos_conhecimento || d.ObjetosConhecimento);
                let basesTec = formatField(d.bases_tecnologicas || d.BasesTecnologicas);
                
                if (basesTec !== tagFalta) {
                    document.getElementById('objetos_conhecimento').value = "OBJETOS DE CONHECIMENTO:\n" + objConhecimento + "\n\nBASES TECNOLÓGICAS:\n" + basesTec;
                } else {
                    document.getElementById('objetos_conhecimento').value = objConhecimento;
                }

                let metods = d.praticas_laboratorio || d.metodologias || d.PraticasLaboratorio || null;
                if (metods) document.getElementById('metodologia_geral').value = formatField(metods);

                let recs = d.recursos_didaticos || d.recursos_tecnologicos || d.RecursosDidaticos || null;
                if (recs) document.getElementById('recursos').value = formatField(recs);

                let refs = d.referencias_bibliograficas || d.referencias || d.ReferenciasBibliograficas || null;
                // If it exists in DB, merge it or use DB. If not, keep standard. Let's keep standard unless DB explicitly overrides.
                // For safety, we will let the default references stay, as they are standard across the school.
                
                window.calcularProgresso(); 
            } else { 
                document.getElementById('comp_especificas').value = tagFalta; 
                document.getElementById('unidade_tematica').value = tagFalta; 
                document.getElementById('habilidades').value = tagFalta; 
                document.getElementById('objetos_conhecimento').value = tagFalta; 
            } 
        } catch (e) {
            console.error("Erro ao puxar dados da matriz no Firebase:", e);
        }
    };

    window.adicionarAula = function(d='', h='', desc='', tipo='normal') {
        var id = 'row-' + Date.now() + Math.floor(Math.random()*100);
        var html = `<div class="dynamic-row is-${tipo}" id="${id}">
            <select class="item-tipo-aula" onchange="window.triggerAutoSave();">
                <option value="normal" ${tipo==='normal'?'selected':''}>Aula / Atividade</option>
                <option value="anp" ${tipo==='anp'?'selected':''}>ANP (Não Presencial)</option>
                <option value="avaliacao" ${tipo==='avaliacao'?'selected':''}>Avaliação</option>
                <option value="feriado" ${tipo==='feriado'?'selected':''}>Feriado / Recesso</option>
            </select>
            <input type="date" class="item-data" value="${d}" oninput="window.triggerAutoSave()">
            <input type="text" class="item-horario" placeholder="Ex: 2 Aulas / 13:00" value="${h}" oninput="window.triggerAutoSave()">
            <input type="text" class="item-desc" placeholder="Descrição da aula, metodologia específica..." value="${desc}" oninput="window.triggerAutoSave()">
            <button class="btn btn-danger" onclick="document.getElementById('${id}').remove(); window.triggerAutoSave();">X</button>
        </div>`;
        document.getElementById('aulas-container').insertAdjacentHTML('beforeend', html); window.atualizarContadorAulas();
    };

    window.gerarAulasDoMes = function() {
        const t = document.getElementById('turma').value; const c = document.getElementById('componente').value; const ma = document.getElementById('mes_referencia').value;
        if(!t || !c || !ma) { alert("Preencha Turma, Componente e Mês."); return; }
        const [ano, mes] = ma.split('-'); const dias = new Date(ano, mes, 0).getDate(); document.getElementById('aulas-container').innerHTML = '';
        let add = false;
        for(let d = 1; d <= dias; d++) {
            let dataStr = `${mes}-${d.toString().padStart(2, '0')}`; let isSabadoLetivo = sabadosLetivos.includes(dataStr);
            let ds = new Date(ano, mes - 1, d).getDay(); if(ds === 0 || (ds === 6 && !isSabadoLetivo)) continue;
            let dsBase = isSabadoLetivo ? 3 : ds; 
            if(gradePorTurma[t] && gradePorTurma[t][c]) {
                let aulas = gradePorTurma[t][c].filter(a => a.diaSemana === dsBase);
                if(aulas.length > 0) {
                    if(feriadosFixos[dataStr]) { 
                        window.adicionarAula(`${ano}-${mes}-${d.toString().padStart(2, '0')}`, '', feriadosFixos[dataStr], 'feriado'); 
                        add = true; 
                    } else { 
                        aulas.forEach(a => { 
                            let isAnp = false;
                            if(a.hora) {
                                let h = parseInt(a.hora.split(':')[0]);
                                if (h >= 17 && h < 19) isAnp = true; 
                                if (h >= 22) isAnp = true;
                            }
                            let tipoAula = isAnp ? 'anp' : 'normal';
                            window.adicionarAula(`${ano}-${mes}-${d.toString().padStart(2, '0')}`, a.hora, isSabadoLetivo?"[Sábado Letivo]":"", tipoAula); 
                            add = true; 
                        }); 
                    }
                }
            }
        }
        if(!add) alert("Sem grade cadastrada para esta turma/disciplina."); else { window.mostrarToast("📅 Aulas preenchidas!"); window.calcularProgresso(); window.triggerAutoSave(); }
    };
    
    window.copiarPromptAulas = function() {
        var comp = document.getElementById('componente').value || "[Nome da Disciplina]";
        var met = document.getElementById('metodologia_geral').value || "[Sem metodologia]";
        var qtd = document.querySelectorAll('#aulas-container .dynamic-row').length;
        
        var lista = "";
        document.querySelectorAll('#aulas-container .dynamic-row').forEach((r, i) => {
            let dataStr = r.querySelector('.item-data').value;
            let desc = r.querySelector('.item-desc').value;
            let dataFormatada = dataStr ? dataStr.split('-').reverse().join('/') : 'S/D';
            lista += `${i + 1}. Data: ${dataFormatada} - Aula: ${desc}\n`;
        });
        
        var promptText = `Atue como um professor especialista e me ajude a detalhar as aulas da disciplina de ${comp}.\n\nMinhas Práticas de Laboratório / Metodologias são:\n"${met}"\n\nAbaixo está a listagem das minhas ${qtd} aulas programadas:\n${lista}\nPor favor, crie um roteiro ou sugira dinâmicas práticas, formas de engajamento e detalhes de como conduzir cada uma destas aulas seguindo a metodologia informada e preparando o conteúdo teórico passo a passo.`;
        
        navigator.clipboard.writeText(promptText).then(() => {
            window.mostrarToast("📋 Prompt IA copiado com sucesso! Cole no seu assistente favorito.");
        }).catch(err => {
            window.mostrarToast("❌ Erro ao copiar o prompt.");
        });
    };

    window.limparCronograma = function() { if(confirm("Apagar lista?")) { document.getElementById('aulas-container').innerHTML=''; window.adicionarAula(); window.triggerAutoSave();} };
    window.limparFormulario = function(f=false) { if(f || confirm("Limpar tudo?")) { document.querySelectorAll('input:not([type=checkbox]), textarea:not(#referencias)').forEach(i=>i.value=''); document.getElementById('turma').value=''; window.atualizarDisciplinas(); document.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=false); document.getElementById('aulas-container').innerHTML=''; window.adicionarAula(); document.getElementById('id_plano_nuvem').value=''; document.getElementById('tipo_plano').value='Plano Mensal'; window.calcularProgresso(); window.atualizarContadorAulas(); localStorage.removeItem('sardinha_autosave'); } };

    window.formatList = function(text) { 
        if(!text) return ''; if(text.includes('⚠️')) return `<span style="color:red; font-weight:bold;">${text}</span>`;
        var lines = text.split('\n'); var html = '<ul class="lista-competencias">';
        lines.forEach(l => { var trim = l.trim(); if(trim.startsWith('•') || trim.startsWith('-')) html += '<li>' + trim.substring(1).trim() + '</li>'; else if(trim) html += '<li style="list-style:none; margin-left:-25px; margin-top:8px; font-weight:bold;">' + trim + '</li>'; });
        return html + '</ul>'; 
    };

    window.formatTextoLivre = function(text) {
        if(!text) return '';
        return text.replace(/\n/g, '<br>');
    };

    function getWeekOfMonth(dateStr) {
        if(!dateStr) return 0;
        let [y, m, d] = dateStr.split('-');
        let date = new Date(y, m - 1, d);
        let startWeekDayIndex = new Date(y, m - 1, 1).getDay(); 
        return Math.ceil((date.getDate() + startWeekDayIndex) / 7);
    }

    window.gerarPlano = function() {
        var tNome = document.getElementById('turma').options[document.getElementById('turma').selectedIndex]?.text || "-";
        var c = document.getElementById('componente').value || "-";
        var tp = document.getElementById('tipo_plano').value;
        var docTipoExt = tp.toUpperCase();
        var mr = document.getElementById('mes_referencia').value; mr = mr ? mr.split('-').reverse().join('/') : "-";
        var cg = []; document.querySelectorAll('input[name="comp_geral"]:checked').forEach(cb => cg.push('<li>' + cb.value + '</li>'));
        
        // Gerador do Cronograma em Tabela com Bordas
        var aHTML = `<table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10pt; border: 1px solid #000;">
            <thead>
                <tr>
                    <th style="border: 1px solid #000; padding: 8px; background:#e2e8f0; width: 15%; text-align:center;">DATA</th>
                    <th style="border: 1px solid #000; padding: 8px; background:#e2e8f0; width: 15%; text-align:center;">HORÁRIO</th>
                    <th style="border: 1px solid #000; padding: 8px; background:#e2e8f0; text-align:left;">TIPO / DESCRIÇÃO DA ATIVIDADE</th>
                </tr>
            </thead>
            <tbody>`; 
        
        var currentGrouping = "";
        
        document.querySelectorAll('#aulas-container .dynamic-row').forEach(r => {
            let dt = r.querySelector('.item-data').value, hr = r.querySelector('.item-horario').value, desc = r.querySelector('.item-desc').value, tipo = r.querySelector('.item-tipo-aula').value;
            let dataFormatada = dt ? dt.split('-').reverse().join('/') : "__/__/____";

            if(tp === "Plano Semanal" && dt) {
                let week = getWeekOfMonth(dt);
                if(week !== currentGrouping) {
                    currentGrouping = week;
                    aHTML += `<tr><td colspan="3" style="background:#f1f5f9; font-weight:bold; padding:8px; border:1px solid #000; text-align:center; text-transform:uppercase;">SEMANA ${week}</td></tr>`;
                }
            } else if ((tp === "Plano Bimestral" || tp === "Plano Semestral" || tp === "Plano de Curso") && dt) {
                 let month = dt.split('-')[1];
                 if(month !== currentGrouping) {
                     currentGrouping = month;
                     let monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
                     aHTML += `<tr><td colspan="3" style="background:#f1f5f9; font-weight:bold; padding:8px; border:1px solid #000; text-align:center; text-transform:uppercase;">MÊS: ${monthNames[parseInt(month)-1]}</td></tr>`;
                 }
            }

            let bg = "#ffffff", textPrefix = "", textColor = "#000";
            if(tipo === 'feriado') { bg = "#fef9c3"; textPrefix = "FERIADO: "; textColor = "#a16207"; hr = "-"; }
            else if(tipo === 'anp') { bg = "#fef2f2"; textPrefix = "[ANP / NÃO PRESENCIAL] "; textColor = "#b91c1c"; }
            else if(tipo === 'avaliacao') { bg = "#eff6ff"; textPrefix = "[AVALIAÇÃO] "; textColor = "#0369a1"; }

            if(desc.trim() || dt) {
                aHTML += `<tr style="background-color: ${bg};">
                    <td style="border: 1px solid #000; padding: 6px; text-align:center; font-weight:bold;">${dataFormatada}</td>
                    <td style="border: 1px solid #000; padding: 6px; text-align:center;">${hr}</td>
                    <td style="border: 1px solid #000; padding: 6px;"><strong style="color:${textColor};">${textPrefix}</strong>${desc}</td>
                </tr>`;
            }
        });
        aHTML += `</tbody></table>`;
        
        var met = window.formatList(document.getElementById('metodologia_geral').value);
        if(tp !== "Plano de Curso") met += '<br><strong style="display:block; margin-top:15px; padding-bottom:5px; font-size: 10pt;">CRONOGRAMA / REGISTRO DE AULAS:</strong>' + aHTML;
        
        var tableAvaliacao = `<table style="width: 100%; border-collapse: collapse; margin-top: 5px; border: 1px solid #000; font-size: 10pt;">
            <thead>
                <tr><th style="border: 1px solid #000; padding: 6px; background:#f1f5f9; text-align: left;">ETAPAS</th><th style="border: 1px solid #000; padding: 6px; background:#f1f5f9; width:120px; text-align: center;">VALOR</th></tr>
            </thead>
            <tbody>
                <tr><td style="border: 1px solid #000; padding: 6px;">Avaliações ou simulados</td><td style="border: 1px solid #000; padding: 6px; text-align:center;">4,0</td></tr>
                <tr><td style="border: 1px solid #000; padding: 6px;">Trabalhos, Debates, Pesquisas, Relatórios e/ou Seminários</td><td style="border: 1px solid #000; padding: 6px; text-align:center;">2,0</td></tr>
                <tr><td style="border: 1px solid #000; padding: 6px;">Teste 1</td><td style="border: 1px solid #000; padding: 6px; text-align:center;">1,5</td></tr>
                <tr><td style="border: 1px solid #000; padding: 6px;">Teste 2</td><td style="border: 1px solid #000; padding: 6px; text-align:center;">1,5</td></tr>
                <tr><td style="border: 1px solid #000; padding: 6px;">Assiduidade, Material Didático</td><td style="border: 1px solid #000; padding: 6px; text-align:center;">1,0</td></tr>
            </tbody>
        </table>`;
        var obsAvaliacao = document.getElementById('avaliacao_geral').value.trim();
        if (obsAvaliacao) {
            tableAvaliacao += `<br><strong style="font-size: 10pt;">Observações da Avaliação:</strong><p style="margin-top: 5px; font-size: 10pt;">${obsAvaliacao.replace(/\n/g,'<br>')}</p>`;
        }

        let habSaeto = document.getElementById('habilidades_saeto').value.trim();
        let trSaeto = habSaeto ? `<tr><td class="secao-titulo">Habilidades SAETO / Outros</td></tr><tr><td style="padding: 10px;">${window.formatTextoLivre(habSaeto)}</td></tr>` : '';

        let obsText = document.getElementById('observacoes').value.trim();
        let trObservacoes = obsText ? `<tr><td class="secao-titulo">Observações Adicionais</td></tr><tr><td style="padding: 10px;">${window.formatTextoLivre(obsText)}</td></tr>` : '';
        
        let refText = document.getElementById('referencias').value.trim();

        var html = `<div class="doc-header"><img src="https://www.to.gov.br/assets/images/brasao.png" class="doc-logo" onerror="this.style.display='none'"><div class="doc-header-text"><strong>ESTADO DO TOCANTINS</strong><br>SECRETARIA DA EDUCAÇÃO<br><strong>ESCOLA ESTADUAL ALMEIDA SARDINHA</strong><br><span>ITACAJÁ - TO</span></div></div>
        <div class="doc-meta"><p><strong>Turma:</strong> ${tNome}</p><p><strong>Tipo de Documento:</strong> ${docTipoExt}</p><p><strong>Data/Referência:</strong> ${mr}</p><p><strong>Componente Curricular:</strong> ${c}</p><p style="grid-column: span 2;"><strong>Professor(a):</strong> ${perfilUsuario.nome||"________________"} - ${perfilUsuario.turno||""}</p></div>
        <table class="table-plano"><tbody>
        <tr><td class="secao-titulo">${docTipoExt}</td></tr>
        <tr><td class="secao-titulo">Competências Gerais da BNCC</td></tr><tr><td>${cg.length>0?'<ul class="lista-competencias">'+cg.join('')+'</ul>':'&nbsp;'}</td></tr>
        <tr><td class="secao-titulo">Competências Específicas</td></tr><tr><td>${window.formatList(document.getElementById('comp_especificas').value)}</td></tr>
        <tr><td class="secao-titulo">Unidade Temática / Campos de Atuação</td></tr><tr><td>${window.formatList(document.getElementById('unidade_tematica').value)}</td></tr>
        <tr><td class="secao-titulo">Habilidades Associadas</td></tr><tr><td>${window.formatList(document.getElementById('habilidades').value)}</td></tr>
        <tr><td class="secao-titulo">Objetos de Conhecimento e Bases Tecnológicas</td></tr><tr><td>${window.formatList(document.getElementById('objetos_conhecimento').value)}</td></tr>
        <tr><td class="secao-titulo">Práticas de Laboratório / Metodologias</td></tr><tr><td>${met}</td></tr>
        <tr><td class="secao-titulo">Recursos Didáticos e Tecnológicos</td></tr><tr><td>${window.formatList((document.getElementById('recursos')?.value || ""))}</td></tr>
        <tr><td class="secao-titulo">Processo de Avaliação (Distribuição de Pontos)</td></tr><tr><td style="padding: 10px;">${tableAvaliacao}</td></tr>
        <tr><td class="secao-titulo">Referências Bibliográficas</td></tr><tr><td style="padding: 10px;">${window.formatTextoLivre(refText)}</td></tr>
        ${trSaeto}
        ${trObservacoes}
        </tbody></table>
        <div class="assinaturas" style="display: flex; justify-content: space-around; margin-top: 50px; text-align: center;">
            <div style="width: 40%; border-top: 1px solid #000; padding-top: 5px;">Professor(a)<br><span style="font-size: 9pt;">Assinatura do Docente</span></div>
            <div style="width: 40%; border-top: 1px solid #000; padding-top: 5px;">Coordenação Pedagógica<br><span style="font-size: 9pt;">Equipe Gestora</span></div>
        </div>`;
        
        document.getElementById('conteudo-gerado').innerHTML = html; document.getElementById('app-layout').style.display = 'none'; document.getElementById('resultado-wrapper').style.display = 'block'; window.scrollTo(0,0);
    };

    window.voltarEdicao = function() { document.getElementById('app-layout').style.display = 'flex'; document.getElementById('resultado-wrapper').style.display = 'none'; };
    window.adicionarAula();
