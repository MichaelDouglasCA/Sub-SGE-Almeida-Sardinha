
    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
    import { getFirestore, collection, addDoc, getDocs, doc, setDoc, query, where, serverTimestamp, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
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

    window.dbInstance = db;
    window.dbCollection = collection;
    window.dbAddDoc = addDoc;
    window.serverTimestamp = serverTimestamp;

    window.currentUser = null;
    window.provasCache = {};

    onAuthStateChanged(auth, (user) => {
        if (user) {
            window.currentUser = user;
            document.getElementById('loginOverlay').style.display = 'none';
            document.getElementById('userProfileInfo').classList.remove('hidden');
            
            const emailPrefix = user.email.split('@')[0];
            const userName = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

            document.getElementById('userName').innerText = userName;
            document.getElementById('userEmail').innerText = user.email;
            document.getElementById('userAvatar').src = `https://ui-avatars.com/api/?name=${userName}&background=3b82f6&color=fff&bold=true`;
            
            window.restaurarRascunhoLocal();
        } else {
            window.currentUser = null;
            document.getElementById('loginOverlay').style.display = 'flex';
            document.getElementById('userProfileInfo').classList.add('hidden');
        }
    });

    window.loginComEmail = async () => {
        const email = document.getElementById('emailInput').value.trim();
        const pass = document.getElementById('passwordInput').value.trim();
        if(!email || !pass) return Swal.fire('Aviso', 'Preencha o e-mail e a senha.', 'warning');

        try { Swal.fire({ title: 'Autenticando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() }); await signInWithEmailAndPassword(auth, email, pass); Swal.close(); } 
        catch (error) { Swal.fire('Erro no Login', 'Verifique seu e-mail e senha. ' + error.message, 'error'); }
    };

    window.registrarComEmail = async () => {
        const email = document.getElementById('emailInput').value.trim();
        const pass = document.getElementById('passwordInput').value.trim();
        if(!email || !pass) return Swal.fire('Aviso', 'Preencha o e-mail e a senha.', 'warning');
        if(pass.length < 6) return Swal.fire('Aviso', 'A senha deve ter pelo menos 6 caracteres.', 'warning');

        try { Swal.fire({ title: 'Criando conta...', allowOutsideClick: false, didOpen: () => Swal.showLoading() }); await createUserWithEmailAndPassword(auth, email, pass); Swal.close(); } 
        catch (error) { if(error.code === 'auth/email-already-in-use') { Swal.fire('Erro', 'Este e-mail já está em uso.', 'error'); } else { Swal.fire('Erro', error.message, 'error'); } }
    };

    window.logout = async () => { await signOut(auth); window.location.reload(); };




    // --- LÓGICAS DO EDITOR E CONSTRUTOR ---
    window.qCount = 0; window.correctAnswers = {}; window.questionWeights = {}; 
    window.teacherMode = false; window.colunasAtuais = 1; window.isHeaderHidden = false; window.currentImageTargetId = null; 

    // TAB SWITCHER MODAL CONFIG
    window.switchTabConfig = function(tabId) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.querySelector(`.tab-btn[onclick*="${tabId}"]`).classList.add('active');
        document.getElementById(tabId).classList.add('active');
    }

    // MULTI ANP LOGIC
    window.adicionarANP = function() {
        const container = document.getElementById('container-anp-tags');
        const badge = document.createElement('div');
        badge.className = 'anp-badge';
        badge.innerHTML = `<span><span contenteditable="true" class="outline-none border-b border-dashed border-red-300">Data</span>: <span contenteditable="true" class="outline-none border-b border-dashed border-red-300">Carga</span></span><button onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button>`;
        container.appendChild(badge);
        window.salvarRascunhoLocal();
    }

    // CONTROLE DE ESPAÇAMENTO GLOBAL
    window.mudarEspacamento = function(tipo) {
        const doc = document.getElementById('documento-prova');
        doc.classList.remove('espacamento-compacto', 'espacamento-normal', 'espacamento-amplo');
        doc.classList.add(`espacamento-${tipo}`);
        window.salvarRascunhoLocal();
    }

    // DIVISÃO AVANÇADA DE COLUNAS
    window.toggleColumns = function() { 
        window.colunasAtuais = (window.colunasAtuais % 3) + 1; // Ciclo 1 -> 2 -> 3 -> 1
        const container = document.getElementById('prova-content');
        const btn = document.getElementById('btn-cols');
        
        container.classList.remove('colunas-2', 'colunas-3');
        
        if(window.colunasAtuais === 2) { 
            container.classList.add('colunas-2');
            btn.innerHTML = '<i class="fas fa-columns w-6 text-center text-white"></i> 2 Colunas Ativas'; 
            btn.classList.add('active-toggle'); 
        } 
        else if (window.colunasAtuais === 3) {
            container.classList.add('colunas-3');
            btn.innerHTML = '<i class="fas fa-table w-6 text-center text-white"></i> 3 Colunas Ativas'; 
            btn.classList.add('active-toggle'); 
        }
        else { 
            btn.innerHTML = '<i class="fas fa-align-justify w-6 text-center text-slate-400"></i> 1 Coluna (Normal)'; 
            btn.classList.remove('active-toggle'); 
        } 
        window.salvarRascunhoLocal();
    }

    // --- AUTO-SAVE AVANÇADO E PROTEÇÃO --- //
    window.baseFontSize = 11;
    
    window.salvarRascunhoLocal = function() {
        if(window.qCount === 0 && !document.getElementById('campoTituloProva').innerText) return;
        
        // Determinar espaçamento atual
        let espAtual = 'normal';
        if(document.getElementById('documento-prova').classList.contains('espacamento-compacto')) espAtual = 'compacto';
        if(document.getElementById('documento-prova').classList.contains('espacamento-amplo')) espAtual = 'amplo';

        const state = {
            html: document.getElementById('prova-content').innerHTML,
            weights: window.questionWeights,
            answers: window.correctAnswers,
            count: window.qCount,
            title: document.getElementById('campoTituloProva').innerText,
            disc: document.getElementById('campoDisciplina').innerText,
            inst: document.querySelector('#instrucoes-prova ul').innerHTML,
            docType: document.getElementById('tipoDocumentoSelect').value,
            fontSize: window.baseFontSize,
            mostrarPesos: window.mostrarPesos,
            colunasAtuais: window.colunasAtuais,
            espacamento: espAtual,
            anpHtml: document.getElementById('container-anp-tags').innerHTML
        };
        
        try {
            localStorage.setItem('edtech_draft', JSON.stringify(state));
            const ind = document.getElementById('save-status');
            if(ind) { ind.style.opacity = '1'; setTimeout(() => ind.style.opacity = '0', 2000); }
        } catch (e) {
            console.error("Erro ao salvar rascunho:", e);
            if (e.name === 'QuotaExceededError') {
                Swal.fire('Aviso de Armazenamento', 'A sua prova ficou muito pesada (geralmente por causa de muitas imagens). O salvamento automático foi pausado. Tente salvar no banco de dados agora!', 'warning');
            }
        }
    };

    window.restaurarRascunhoLocal = function() {
        const draft = localStorage.getItem('edtech_draft');
        if(draft) {
            Swal.fire({
                title: 'Rascunho Encontrado!', text: 'Você tinha uma prova em andamento. Deseja restaurá-la?', icon: 'info', showCancelButton: true, confirmButtonText: 'Sim, restaurar', cancelButtonText: 'Não, limpar'
            }).then((res) => {
                if(res.isConfirmed) {
                    const state = JSON.parse(draft);
                    document.getElementById('prova-content').innerHTML = state.html;
                    window.questionWeights = state.weights;
                    window.correctAnswers = state.answers;
                    window.qCount = state.count;
                    document.getElementById('campoTituloProva').innerText = state.title;
                    document.getElementById('campoDisciplina').innerText = state.disc;
                    if(state.inst) document.querySelector('#instrucoes-prova ul').innerHTML = state.inst;
                    
                    if(state.docType) {
                        document.getElementById('tipoDocumentoSelect').value = state.docType;
                        window.mudarTipoDocumento(state.docType); 
                    }
                    
                    if(state.fontSize) {
                        window.baseFontSize = state.fontSize;
                        document.getElementById('prova-content').style.fontSize = window.baseFontSize + 'pt';
                        if(document.getElementById('indicador-fonte')) document.getElementById('indicador-fonte').innerText = window.baseFontSize + 'pt';
                    }

                    if(state.mostrarPesos) {
                        window.mostrarPesos = false; 
                        window.toggleMostrarPesos(); 
                    }

                    if(state.colunasAtuais) {
                        window.colunasAtuais = state.colunasAtuais - 1; // force trigger
                        window.toggleColumns();
                    }

                    if(state.espacamento) {
                        document.getElementById('selectEspacamento').value = state.espacamento;
                        window.mudarEspacamento(state.espacamento);
                    }

                    if(state.anpHtml && document.getElementById('container-anp-tags')) {
                        document.getElementById('container-anp-tags').innerHTML = state.anpHtml;
                    }

                    window.atualizarContadores();
                    
                    document.querySelectorAll('input[type="radio"].mark-correct').forEach(r => {
                        r.addEventListener('change', function() {
                            const qid = this.name.replace('q', '');
                            window.setCorrectAnswer(qid, this.value);
                        });
                    });
                    
                    Swal.fire('Restaurado', 'Seu rascunho foi carregado.', 'success');
                } else {
                    localStorage.removeItem('edtech_draft');
                }
            });
        }
    };

    document.getElementById('prova-content').addEventListener('input', () => { window.salvarRascunhoLocal(); });
    document.getElementById('secao-cabecalho').addEventListener('input', () => { window.salvarRascunhoLocal(); });

    document.addEventListener("paste", function(e) {
        if (e.target.isContentEditable) {
            e.preventDefault();
            let text = (e.originalEvent || e).clipboardData.getData('text/plain');
            document.execCommand('insertText', false, text);
        }
    });

    window.formatarTexto = function(comando, valor = null) { document.execCommand(comando, false, valor); window.salvarRascunhoLocal(); };
    
    // FUNÇÕES DE ZOOM DA PÁGINA E TAMANHO DE LETRA
    window.zoomLevel = 1.0;
    window.mudarZoom = function(delta) {
        window.zoomLevel += delta;
        if(window.zoomLevel < 0.5) window.zoomLevel = 0.5;
        if(window.zoomLevel > 1.5) window.zoomLevel = 1.5;
        document.documentElement.style.setProperty('--page-zoom', window.zoomLevel);
        const indicador = document.getElementById('indicador-zoom');
        if (indicador) indicador.innerText = Math.round(window.zoomLevel * 100) + '%';
    }

    window.mudarTamanhoFonte = function(d) { 
        window.baseFontSize += d; 
        if(window.baseFontSize < 9) window.baseFontSize = 9; 
        if(window.baseFontSize > 18) window.baseFontSize = 18; 
        document.getElementById('prova-content').style.fontSize = window.baseFontSize + 'pt'; 
        const indicador = document.getElementById('indicador-fonte');
        if(indicador) indicador.innerText = window.baseFontSize + 'pt'; 
        window.salvarRascunhoLocal(); 
    }

    window.abrirModalConfig = function() {
        const savedProfile = JSON.parse(localStorage.getItem('edtech_user_profile') || '{}');
        document.getElementById('configProf').value = savedProfile.prof || document.getElementById('userName')?.innerText || "Michael Douglas Cruz Alves";
        document.getElementById('configEscola').value = savedProfile.escola || "ESCOLA ESTADUAL ALMEIDA SARDINHA";
        document.getElementById('configSubtitulo').value = savedProfile.subtitulo || "Escola Pública Estadual";
        document.getElementById('configEndereco').value = savedProfile.endereco || "Endereço: Rua B, Centro, Itacajá - TO, CEP: 77720-000 | Telefone: (63) 3439-1222";
        if (savedProfile.turno) document.getElementById('configTurno').value = savedProfile.turno;
        
        const hoje = new Date().toISOString().split('T')[0];
        document.getElementById('configData').value = hoje;
        window.openModal('modalConfigInicial');
    };

    window.aplicarConfigIniciais = function() {
        const prof = document.getElementById('configProf').value;
        const escola = document.getElementById('configEscola').value;
        const subtitulo = document.getElementById('configSubtitulo').value;
        const endereco = document.getElementById('configEndereco').value;
        const disciplina = document.getElementById('configDisciplina').value;
        const turno = document.getElementById('configTurno').value;
        const salvarPadrao = document.getElementById('configSalvarPadrao').checked;
        
        if (salvarPadrao) {
            localStorage.setItem('edtech_user_profile', JSON.stringify({ prof: prof, escola: escola, subtitulo: subtitulo, endereco: endereco, turno: turno }));
        }

        const dataBruta = document.getElementById('configData').value;
        let dataFormatada = "___/___/202_";
        if(dataBruta) { const [ano, mes, dia] = dataBruta.split('-'); dataFormatada = `${dia}/${mes}/${ano}`; }

        if(prof) document.getElementById('campoNomeProfessor').innerText = prof;
        if(escola) document.getElementById('campoNomeEscola').innerText = escola;
        if(subtitulo) document.getElementById('campoSubtituloEscola').innerText = subtitulo;
        if(endereco) document.getElementById('campoEnderecoEscola').innerText = endereco;
        
        if(disciplina) document.getElementById('campoDisciplina').innerText = disciplina;
        if(turno) document.getElementById('campoTurno').innerText = turno;
        document.getElementById('campoData').innerText = dataFormatada;

        window.closeModals(); window.salvarRascunhoLocal(); 
        Swal.fire({icon: 'success', title: 'Configurações Aplicadas!', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000});
    };

    window.salvarProvaCompleta = async function(isLote = false, modelosLote = null) {
        if(!window.currentUser) return Swal.fire('Erro', 'Você precisa fazer login!', 'error');

        const questoes = document.querySelectorAll('.question-item');
        if(questoes.length === 0 && !isLote) return Swal.fire('Aviso', 'A prova está vazia!', 'warning');
        
        const disciplinaTexto = document.getElementById('campoDisciplina').innerText.trim() || 'Geral';
        const tituloTexto = document.getElementById('campoTituloProva').innerText.trim();
        const turmaTexto = document.getElementById('campoTurma').innerText.trim() || 'Geral';
        
        const dataExtraida = document.getElementById('campoData').innerText.trim();
        let mes = new Date().getMonth() + 1; 
        if (dataExtraida.includes('/')) {
            mes = dataExtraida.split('/')[1]; 
        }

        let questoesBase = [];
        if(!isLote) {
            document.querySelectorAll('#prova-content > div').forEach(el => {
                if(el.classList.contains('text-block')) { 
                    const txtNode = el.querySelector('div[contenteditable]'); 
                    if(txtNode) questoesBase.push({ isQuestao: false, tipo: 'texto', html: txtNode.innerHTML }); 
                } 
                else if (el.classList.contains('page-break-block')) { 
                    questoesBase.push({ isQuestao: false, tipo: 'page-break' }); 
                }
                else if (el.classList.contains('question-item')) {
                    const qid = el.dataset.qid; const tipo = el.dataset.qtype; const peso = window.questionWeights[qid] || 1; const tema = el.dataset.tema || '';
                    const enunciado = el.querySelector('.enunciado-area > div').innerHTML; const correta = window.correctAnswers[qid] || null;
                    let alternativas = [];
                    if(tipo === 'multipla' || tipo === 'vf' || tipo === 'associacao' || tipo === 'ordenacao') {
                        const letras = ['A','B','C','D','E', 'F', 'G', 'H', 'I', 'J'];
                        el.querySelectorAll('.alternativas li').forEach((li, idx) => { alternativas.push({ texto: li.querySelector('span[contenteditable]').innerHTML, isCorrect: letras[idx] === correta }); });
                    }
                    let afirmacoes = []; if(tipo === 'vf') { el.querySelectorAll('.vf-statement span[contenteditable]').forEach(span => afirmacoes.push(span.innerHTML)); }
                    
                    let colunaEsq = []; let colunaDir = []; let ordenacaoItems = [];
                    if(tipo === 'associacao') {
                        el.querySelectorAll(`.col-esq .flex.gap-2 span[contenteditable]`).forEach(s => colunaEsq.push(s.innerHTML));
                        el.querySelectorAll(`.col-dir .flex.gap-2 span[contenteditable]`).forEach(s => colunaDir.push(s.innerHTML));
                    }
                    if(tipo === 'ordenacao') {
                        el.querySelectorAll(`.ordenacao-container .flex.gap-2 span[contenteditable]`).forEach(s => ordenacaoItems.push(s.innerHTML));
                    }

                    let respostaDiscursiva = ''; if(tipo === 'aberta') { respostaDiscursiva = el.dataset.respostaDiscursiva || ''; }
                    let numLinhas = 4; if(tipo === 'aberta') { numLinhas = el.querySelectorAll('.linhas-abertas hr').length; }
                    let lineType = el.querySelector('.linhas-abertas')?.dataset.lineType || 'solid';
                    questoesBase.push({ isQuestao: true, tipo, tema, enunciado, peso, alternativas, afirmacoes, correta, respostaDiscursiva, numLinhas, lineType, colunaEsq, colunaDir, ordenacaoItems });
                }
            });
        }

        Swal.fire({
            title: isLote ? 'Salvando Lote na Nuvem' : 'Salvar Prova na Nuvem?',
            text: isLote ? 'O pacote com todos os Tipos será salvo na sua conta privada.' : `Deseja salvar a prova "${tituloTexto}"?`,
            icon: 'question', showCancelButton: true, confirmButtonText: 'Sim, salvar', cancelButtonText: 'Cancelar'
        }).then(async (res) => {
            if(res.isConfirmed) {
                Swal.fire({ title: 'Salvando no Firebase...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                try {
                    const docData = { titulo: tituloTexto, disciplina: disciplinaTexto, turma: turmaTexto, mes: mes, dataCriacao: serverTimestamp(), isLote: isLote, userId: window.currentUser.uid };
                    if(isLote) { docData.modelosLote = modelosLote; } else { docData.questoesBase = questoesBase; }

                    await addDoc(collection(window.dbInstance, "provas_completas"), docData);
                    Swal.fire('Pronto!', `Sua prova foi salva com sucesso.`, 'success');
                    localStorage.removeItem('edtech_draft'); 
                } catch(e) { Swal.fire('Erro', e.message, 'error'); }
            }
        });
    }

    window.abrirModalProvasSalvas = async function() {
        if(!window.currentUser) return Swal.fire('Erro', 'Você precisa fazer login!', 'error');
        window.openModal('modalProvasSalvas');
        const lista = document.getElementById('listaProvasSalvas');
        lista.innerHTML = '<div class="text-center py-10"><i class="fas fa-spinner fa-spin text-yellow-500 text-3xl"></i></div>';
        
        try {
            const snap = await getDocs(query(collection(window.dbInstance, "provas_completas"), where("userId", "==", window.currentUser.uid)));
            let provas = []; snap.forEach(docSnap => provas.push({ id: docSnap.id, ...docSnap.data() })); provas.sort((a,b) => (b.dataCriacao?.toMillis() || 0) - (a.dataCriacao?.toMillis() || 0));

            lista.innerHTML = '';
            if(provas.length === 0) { lista.innerHTML = '<p class="text-center text-slate-500 font-bold py-6">Você ainda não tem provas salvas.</p>'; return; }
            
            provas.forEach(d => {
                window.provasCache[d.id] = d;
                const dataStr = d.dataCriacao ? d.dataCriacao.toDate().toLocaleDateString('pt-BR') : '';
                let botoesLoad = '';
                if(d.isLote && d.modelosLote) {
                    for(let tipo in d.modelosLote) { botoesLoad += `<button onclick="window.carregarProvaNoEditor('${d.id}', '${tipo}')" class="bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg hover:bg-indigo-200 transition text-xs shadow-sm"><i class="fas fa-download"></i> Tipo ${tipo}</button>`; }
                } else {
                    botoesLoad = `<button onclick="window.carregarProvaNoEditor('${d.id}')" class="bg-blue-100 text-blue-700 font-bold px-4 py-2 rounded-lg hover:bg-blue-200 transition text-sm shadow-sm flex items-center gap-2"><i class="fas fa-edit"></i> Carregar para Edição</button>`;
                }

                lista.innerHTML += `
                    <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
                        <div class="flex justify-between items-start">
                            <div><div class="font-black text-slate-800 text-lg">${d.titulo} ${d.isLote ? '<span class="text-[10px] bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded ml-2 align-middle">LOTE</span>' : ''}</div><div class="text-xs font-bold text-slate-500 mt-1"><i class="fas fa-book text-blue-500"></i> ${d.disciplina} • <i class="fas fa-users text-purple-500"></i> ${d.turma || 'Geral'} • <i class="fas fa-calendar"></i> Mês: ${d.mes || '?'}</div></div>
                            <button onclick="window.excluirProvaSalva('${d.id}')" class="text-red-400 hover:text-red-600 transition p-2"><i class="fas fa-trash text-lg"></i></button>
                        </div>
                        <div class="flex flex-wrap gap-2 mt-2 pt-3 border-t border-slate-200">${botoesLoad}</div>
                    </div>`;
            });
        } catch(e) { lista.innerHTML = `<div class="text-red-500 text-center font-bold">Erro: ${e.message}</div>`; }
    }

    window.carregarProvaNoEditor = function(id, tipoLote = null) {
        const d = window.provasCache[id];
        let questoesParaCarregar = [];
        if(d.isLote && tipoLote) { questoesParaCarregar = d.modelosLote[tipoLote]; document.getElementById('campoTituloProva').innerText = d.titulo + " - TIPO " + tipoLote; } 
        else { questoesParaCarregar = d.questoesBase; document.getElementById('campoTituloProva').innerText = d.titulo; }
        
        document.getElementById('campoDisciplina').innerText = d.disciplina;
        if(d.turma) document.getElementById('campoTurma').innerText = d.turma;
        
        document.getElementById('prova-content').innerHTML = ''; document.getElementById('gabarito-area-top').innerHTML = '';
        window.qCount = 0; window.correctAnswers = {}; window.questionWeights = {};

        questoesParaCarregar.forEach(item => {
            if(!item.isQuestao) {
                if(item.tipo === 'texto') {
                    const block = document.createElement('div'); block.className = 'question-block text-block'; 
                    block.innerHTML = `<div class="edit-controls"><button class="ctrl-btn btn-drag"><i class="fas fa-grip-vertical"></i></button><button class="ctrl-btn btn-del" onclick="window.removerBloco(this)"><i class="fas fa-trash"></i></button></div><div contenteditable="true" style="text-align: justify; padding: 14px; font-style: italic; font-family: 'Times New Roman', serif; font-size: 1em; color: #334155; border-left: 3px solid #94a3b8; background: #f8fafc;">${item.html}</div>`; 
                    document.getElementById('prova-content').appendChild(block);
                } else if (item.tipo === 'page-break') { window.addPageBreak(); }
            } else {
                let alternativasTextos = []; let corretaLetra = item.correta || null; const letras = ['A','B','C','D','E','F','G','H','I','J'];
                if(item.alternativas) { item.alternativas.forEach((alt, idx) => { alternativasTextos.push(alt.texto); if(alt.isCorrect) corretaLetra = letras[idx]; }); }
                window.addQuestion(item.tipo, { tema: item.tema, enunciado: item.enunciado, peso: item.peso, alternativas: alternativasTextos, afirmacoes: item.afirmacoes, correta: corretaLetra, respostaDiscursiva: item.respostaDiscursiva, numLinhas: item.numLinhas, lineType: item.lineType, colunaEsq: item.colunaEsq, colunaDir: item.colunaDir, ordenacaoItems: item.ordenacaoItems });
            }
        });

        window.closeModals(); window.salvarRascunhoLocal();
        Swal.fire({icon: 'success', title: 'Prova Carregada!', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500});
    }

    window.excluirProvaSalva = function(id) {
        Swal.fire({ title: 'Excluir Prova?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Sim, excluir' }).then(async (result) => {
            if (result.isConfirmed) {
                try { Swal.fire({ title: 'Excluindo...', allowOutsideClick: false, didOpen: () => Swal.showLoading() }); await deleteDoc(doc(window.dbInstance, "provas_completas", id)); Swal.fire({icon: 'success', title: 'Apagado.', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500}); window.abrirModalProvasSalvas(); } catch(e) { Swal.fire('Erro', e.message, 'error'); }
            }
        });
    }

    // ==========================================
    // SISTEMA DE GABARITOS E CARTÕES RESPOSTA
    // ==========================================
    window.gabaritosCache = {}; window.gabaritoAtualParaSalvar = null; window.tituloGabaritoAtual = "";

    window.acionarSalvarGabarito = async function() {
        if(!window.currentUser) return Swal.fire('Erro', 'Você precisa fazer login!', 'error');
        const questoes = document.querySelectorAll('.question-item');
        if(questoes.length === 0) return Swal.fire('Aviso', 'A prova está vazia.', 'info');

        if(!window.gabaritoAtualParaSalvar) {
            const chaves = {};
            questoes.forEach(q => {
                const qid = q.dataset.qid; const tipo = q.dataset.qtype;
                if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(tipo)) { chaves[qid] = { tipo, resposta: window.correctAnswers[qid] || '' }; } 
                else if(tipo === 'aberta') { chaves[qid] = { tipo, resposta: q.dataset.respostaDiscursiva || '', correcaoManual: true }; }
            });
            window.gabaritoAtualParaSalvar = { "ÚNICO": chaves }; window.tituloGabaritoAtual = document.getElementById('campoTituloProva').innerText;
        }

        const turma = document.getElementById('campoTurma').innerText || "Turma Geral";
        Swal.fire({ title: 'Salvar Chave de Respostas?', text: 'Isso salvará os gabaritos dessa prova na sua conta.', icon: 'question', showCancelButton: true, confirmButtonText: '<i class="fas fa-cloud-upload-alt"></i> Sim, salvar', cancelButtonText: 'Cancelar' }).then(async (res) => {
            if(res.isConfirmed) {
                Swal.fire({ title: 'Salvando Gabaritos...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                try { await addDoc(collection(window.dbInstance, "gabaritos_salvos"), { titulo: window.tituloGabaritoAtual, turma: turma, chaves: window.gabaritoAtualParaSalvar, dataCriacao: serverTimestamp(), userId: window.currentUser.uid }); Swal.fire('Pronto!', 'Gabarito salvo com sucesso!', 'success'); } catch(e) { Swal.fire('Erro', e.message, 'error'); }
            }
        });
    };

    window.abrirModalGabaritosSalvos = async function() {
        if(!window.currentUser) return Swal.fire('Erro', 'Você precisa fazer login!', 'error');
        window.openModal('modalVerGabaritos'); const lista = document.getElementById('listaGabaritosSalvos'); lista.innerHTML = '<div class="text-center py-10"><i class="fas fa-spinner fa-spin text-teal-500 text-3xl"></i></div>';
        
        try {
            const snap = await getDocs(query(collection(window.dbInstance, "gabaritos_salvos"), where("userId", "==", window.currentUser.uid)));
            let gabs = []; snap.forEach(docSnap => gabs.push({ id: docSnap.id, ...docSnap.data() })); gabs.sort((a,b) => (b.dataCriacao?.toMillis() || 0) - (a.dataCriacao?.toMillis() || 0));

            lista.innerHTML = ''; if(gabs.length === 0) { lista.innerHTML = '<p class="text-center text-slate-500 font-bold py-6">Nenhum gabarito salvo na sua conta.</p>'; return; }
            
            gabs.forEach(d => {
                window.gabaritosCache[d.id] = d; const dataStr = d.dataCriacao ? d.dataCriacao.toDate().toLocaleDateString('pt-BR') : 'Data Indisponível'; const tiposNesseGabarito = Object.keys(d.chaves || {}).join(', ');
                lista.innerHTML += `<div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3"><div class="flex justify-between items-start"><div class="w-full"><div class="font-black text-slate-800 leading-tight">${d.titulo}</div><div class="text-[11px] font-bold text-slate-500 mt-1 flex flex-wrap gap-2"><span class="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded"><i class="fas fa-users"></i> ${d.turma || 'Geral'}</span><span class="bg-slate-200 text-slate-600 px-2 py-0.5 rounded"><i class="fas fa-calendar"></i> ${dataStr}</span><span class="bg-teal-100 text-teal-700 px-2 py-0.5 rounded">Tipos: ${tiposNesseGabarito}</span></div></div></div><div class="flex gap-2 mt-2"><button onclick="window.editarChavesGabarito('${d.id}')" class="flex-1 bg-white border border-teal-200 text-teal-600 font-bold py-2 rounded-lg hover:bg-teal-50 transition text-sm shadow-sm flex items-center justify-center gap-2"><i class="fas fa-pen"></i> Editar Chave</button><button onclick="window.excluirGabaritoOficial('${d.id}')" class="bg-white border border-red-200 text-red-500 px-4 py-2 rounded-lg hover:bg-red-50 transition text-sm shadow-sm"><i class="fas fa-trash"></i></button></div></div>`;
            });
        } catch(e) { lista.innerHTML = `<div class="text-red-500 text-center font-bold">Erro: ${e.message}</div>`; }
    }

    window.editarChavesGabarito = function(id) {
        const d = window.gabaritosCache[id];
        let html = `<button onclick="window.abrirModalGabaritosSalvos()" class="mb-4 text-slate-400 text-sm font-bold hover:text-slate-700 transition flex items-center gap-1"><i class="fas fa-arrow-left"></i> Voltar</button><h3 class="font-black text-lg mb-2 text-slate-800 leading-tight"><i class="fas fa-edit text-teal-500 mr-1"></i> Editando: ${d.titulo}</h3><p class="text-xs text-slate-500 mb-4 font-medium">Altere abaixo as respostas objetivas e os espelhos das discursivas.</p>`;
        for(let tipo in d.chaves) {
            html += `<div class="mb-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm"><h4 class="font-black text-slate-700 mb-3 border-b pb-2">PROVA TIPO <span class="text-teal-600">${tipo}</span></h4><div class="space-y-3">`;
            const chavesOrdenadas = Object.keys(d.chaves[tipo]).sort((a,b) => parseInt(a) - parseInt(b));
            chavesOrdenadas.forEach(numQuestao => {
                const item = d.chaves[tipo][numQuestao];
                if(typeof item === 'string') { html += `<div class="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100"><span class="text-sm font-black text-slate-500 w-16">Q${numQuestao.padStart(2,'0')}</span><select id="gab_${id}_${tipo}_${numQuestao}" class="custom-select p-2 border border-slate-300 rounded bg-white font-black text-center text-slate-800">${['A','B','C','D','E','F','G','H','I','J'].map(letra => `<option value="${letra}" ${item === letra ? 'selected' : ''}>${letra}</option>`).join('')}</select></div>`; } 
                else if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(item.tipo)) { html += `<div class="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100"><span class="text-sm font-black text-slate-500 w-16">Q${numQuestao.padStart(2,'0')}</span><select id="gab_${id}_${tipo}_${numQuestao}" class="custom-select p-2 border border-slate-300 rounded bg-white font-black text-center text-slate-800">${['A','B','C','D','E','F','G','H','I','J'].map(letra => `<option value="${letra}" ${item.resposta === letra ? 'selected' : ''}>${letra}</option>`).join('')}</select></div>`; } 
                else if(item.tipo === 'aberta') { html += `<div class="bg-amber-50 p-3 rounded-lg border border-amber-200"><div class="font-black text-amber-700 mb-2">Q${numQuestao.padStart(2,'0')} — Discursiva</div><textarea id="gab_${id}_${tipo}_${numQuestao}" class="w-full p-3 border border-amber-300 rounded-lg bg-white text-sm outline-none" rows="5">${item.resposta || ''}</textarea></div>`; }
            });
            html += `</div></div>`;
        }
        html += `<button onclick="window.salvarEdicaoGabarito('${id}')" class="w-full mt-2 py-4 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl shadow-lg transition"><i class="fas fa-save"></i> SALVAR ALTERAÇÕES</button>`;
        document.getElementById('listaGabaritosSalvos').innerHTML = html;
    };

    window.salvarEdicaoGabarito = async function(id) {
        const d = window.gabaritosCache[id]; const novasChaves = JSON.parse(JSON.stringify(d.chaves));
        for(let tipo in novasChaves) {
            for(let q in novasChaves[tipo]) {
                const campo = document.getElementById(`gab_${id}_${tipo}_${q}`); if(!campo) continue;
                if(typeof novasChaves[tipo][q] === 'string') { novasChaves[tipo][q] = campo.value; } else { novasChaves[tipo][q].resposta = campo.value; }
            }
        }
        try { Swal.fire({title: 'Atualizando...', didOpen: () => Swal.showLoading()}); await updateDoc(doc(window.dbInstance, "gabaritos_salvos", id), { chaves: novasChaves }); Swal.fire({icon: 'success', title: 'Chave Atualizada!', timer: 2000, showConfirmButton: false}); window.abrirModalGabaritosSalvos(); } catch(e) { Swal.fire('Erro', e.message, 'error'); }
    };

    window.excluirGabaritoOficial = function(id) {
        Swal.fire({ title: 'Excluir Gabarito?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Sim, excluir' }).then(async (result) => {
            if (result.isConfirmed) { try { Swal.fire({ title: 'Excluindo...', allowOutsideClick: false, didOpen: () => Swal.showLoading() }); await deleteDoc(doc(window.dbInstance, "gabaritos_salvos", id)); Swal.fire({icon: 'success', title: 'Apagado.', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500}); window.abrirModalGabaritosSalvos(); } catch(e) { Swal.fire('Erro', e.message, 'error'); } }
        });
    }

    // Toggle Line Style for Discursivas
    window.mudarEstiloLinha = function(qid) {
        const container = document.getElementById(`linhas-container-${qid}`);
        if(!container) return;
        const currentType = container.dataset.lineType || 'solid';
        let newType = 'dashed';
        if(currentType === 'solid') newType = 'dashed';
        else if(currentType === 'dashed') newType = 'dotted';
        else newType = 'solid';
        
        container.dataset.lineType = newType;
        const hrs = container.querySelectorAll('hr');
        hrs.forEach(hr => { hr.style.borderBottomStyle = newType; });
        window.salvarRascunhoLocal();
    }

    window.imprimirProva = function() {
        const originalTitle = document.title;
        const turma = document.getElementById('campoTurma').innerText.trim() || "Geral";
        const disciplina = document.getElementById('campoDisciplina').innerText.trim() || "Geral";
        const tipoDocs = document.getElementById('campoTituloProva').innerText.trim();
        const dataStr = document.getElementById('campoData').innerText.trim().replace(/\//g, '-') || "SemData";
        
        document.title = `${disciplina} - ${turma} - ${tipoDocs} - ${dataStr}`;
        // Delay opcional para garantir que o CSS de impressão seja engatilhado sem engasgos
        setTimeout(() => {
            window.print();
            setTimeout(() => { document.title = originalTitle; }, 1000);
        }, 300);
    };

    window.atualizarContadores = function() { 
        const count = document.querySelectorAll('.question-item').length; 
        document.getElementById('header-contador-questoes').innerHTML = `<i class="fas fa-list-ol"></i> ${count} Questões`; 
        
        let t = 0; 
        document.querySelectorAll('.question-item').forEach(q => {
            let peso = window.questionWeights[q.dataset.qid];
            if(peso !== undefined) t += parseFloat(peso);
        }); 
        
        // Garante que problemas de ponto flutuante do JavaScript não exibam 9.99
        t = Math.round(t * 100) / 100;
        
        document.getElementById('pontuacao-total').innerHTML = `<i class="fas fa-star text-yellow-500"></i> ${t.toFixed(2)} pts`; 
        const hv = document.getElementById('header-valor-prova'); 
        if(hv) hv.innerText = t.toFixed(2).replace('.', ','); 
        
        window.salvarRascunhoLocal(); 
    }

    window.limparProva = function() {
        if(window.qCount === 0) return; 
        Swal.fire({ 
            title: 'Limpar Documento?', 
            text: 'Todo o conteúdo não salvo será perdido.', 
            icon: 'warning', 
            showCancelButton: true, 
            confirmButtonColor: '#ef4444', 
            confirmButtonText: 'Sim, limpar' 
        }).then((res) => { 
            if(res.isConfirmed) { 
                document.getElementById('prova-content').innerHTML = ''; 
                document.getElementById('gabarito-area-top').innerHTML = ''; 
                window.qCount = 0; 
                window.correctAnswers = {}; 
                window.questionWeights = {}; 
                window.atualizarContadores(); 
                window.gabaritoAtualParaSalvar = null; 
                localStorage.removeItem('edtech_draft'); 
                Swal.fire({icon: 'success', title: 'Documento Limpo', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500}); 
            } 
        });
    }

    window.mudarLogo = function(input, imgId) { if (input.files && input.files[0]) { const reader = new FileReader(); reader.onload = function(e) { document.getElementById(imgId).src = e.target.result; }; reader.readAsDataURL(input.files[0]); } }
    window.togglePreview = function() { document.body.classList.toggle('preview-mode'); const btn = document.getElementById('btn-preview'); if(document.body.classList.contains('preview-mode')) { btn.innerHTML = '<i class="fas fa-eye text-blue-600"></i> <span class="text-blue-700">Modo de Impressão</span>'; btn.classList.add('bg-blue-50', 'border-blue-200'); } else { btn.innerHTML = '<i class="fas fa-desktop text-slate-400"></i> Preview'; btn.classList.remove('bg-blue-50', 'border-blue-200'); } }
    window.toggleHeader = function() { window.isHeaderHidden = !window.isHeaderHidden; const secao = document.getElementById('secao-cabecalho'); const btn = document.querySelector('.btn-hide-header i'); if(window.isHeaderHidden) { secao.classList.add('header-hidden'); btn.className = 'fas fa-eye'; Swal.fire({icon: 'info', title: 'Cabeçalho oculto.', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500}); } else { secao.classList.remove('header-hidden'); btn.className = 'fas fa-eye-slash'; } }
    
    window.mudarTipoDocumento = function(tipo) { 
        const titulo = document.getElementById('campoTituloProva'); const inst = document.querySelector('#instrucoes-prova ul'); const val = document.getElementById('cell-valor-nota'); const data = document.getElementById('cell-data'); const bim = document.getElementById('cell-bimestre'); const carga = document.getElementById('container-carga-horaria'); carga.style.display = 'none';
        if(tipo === 'prova') { titulo.innerText = 'AVALIAÇÃO OFICIAL BIMESTRAL'; val.style.display = 'flex'; data.colSpan = 1; if(bim) bim.style.display = 'flex'; inst.innerHTML = `<li>Para as questões objetivas, há apenas <b>UMA</b> resposta correta.</li><li>As respostas devem ser marcadas no <b>Cartão Resposta</b> preenchendo a bolinha completamente.</li><li>Use caneta esferográfica transparente de tinta preta ou azul.</li><li>Rasuras no Cartão Resposta implicarão na anulação da questão.</li>`; } 
        else if(tipo === 'atividade_avaliativa') { titulo.innerText = 'ATIVIDADE AVALIATIVA'; val.style.display = 'flex'; data.colSpan = 1; if(bim) bim.style.display = 'flex'; inst.innerHTML = `<li>Leia atentamente todas as questões antes de responder.</li><li>Responda com clareza e apresente os cálculos/justificativas.</li><li>Revise sua atividade antes de entregar ao professor.</li>`; } 
        else if(tipo === 'fixacao') { titulo.innerText = 'EXERCÍCIOS DE FIXAÇÃO'; val.style.display = 'none'; data.colSpan = 2; if(bim) bim.style.display = 'flex'; inst.innerHTML = `<li>Esta atividade <b>não vale nota</b> e serve para fixação.</li><li>Resolva as questões para testar seus conhecimentos.</li><li>Em caso de dúvidas, consulte seu material ou o professor.</li>`; } 
        else if(tipo === 'anp') { titulo.innerText = 'ATIVIDADE NÃO PRESENCIAL (ANP)'; carga.style.display = 'block'; val.style.display = 'flex'; data.colSpan = 1; if(bim) bim.style.display = 'flex'; inst.innerHTML = `<li>Esta Atividade Não Presencial (ANP) equivale à carga horária registrada no cabeçalho.</li><li>Responda com atenção e devolva no prazo estipulado pelo professor.</li><li>Em caso de dúvidas, utilize os canais oficiais de comunicação da escola.</li>`; } 
        window.salvarRascunhoLocal(); 
    }
    
    window.distribuirPontos = function() { 
        const qt = document.querySelectorAll('#prova-content .question-item').length; 
        if(qt === 0) return Swal.fire('Aviso', 'Adicione questões à prova primeiro.', 'warning'); 
        Swal.fire({ title: 'Distribuir Pontos', text: `Dividir a pontuação total entre as ${qt} questões:`, input: 'number', inputValue: 10, inputAttributes: { min: 0, step: 0.1 }, showCancelButton: true, confirmButtonText: 'Aplicar', confirmButtonColor: '#2563eb' }).then((res) => { 
            if (res.isConfirmed && res.value) { 
                const valorTotal = parseFloat(res.value);
                const p = valorTotal / qt; 
                // Evitando dízima periódica
                const valorArredondado = Math.round(p * 100) / 100;
                
                document.querySelectorAll('.question-item').forEach(q => { 
                    window.atualizarPeso(q.dataset.qid, valorArredondado); 
                    const i = q.querySelector('.btn-config input'); 
                    if(i) i.value = valorArredondado.toFixed(2); 
                }); 
                Swal.fire('Pronto!', `Cada questão vale ${valorArredondado.toFixed(2)} pts.`, 'success'); 
            } 
        }); 
    }
    
    // EXIBIR OU OCULTAR PESOS
    window.mostrarPesos = false;
    window.toggleMostrarPesos = function() {
        window.mostrarPesos = !window.mostrarPesos;
        const btn = document.getElementById('btn-pesos');
        if(window.mostrarPesos) { document.body.classList.add('show-pesos'); btn.classList.add('active-toggle'); btn.innerHTML = '<i class="fas fa-balance-scale w-6 text-center text-white"></i> Pesos Visíveis'; } 
        else { document.body.classList.remove('show-pesos'); btn.classList.remove('active-toggle'); btn.innerHTML = '<i class="fas fa-balance-scale w-6 text-center text-blue-400"></i> Mostrar Pesos na Prova'; }
        window.salvarRascunhoLocal();
    }

    // --- NOVAS FUNÇÕES DE ORDENAÇÃO E EMBARALHAMENTO ---
    window.embaralharQuestoes = function() {
        const container = document.getElementById('prova-content'); const questoes = Array.from(container.querySelectorAll('.question-item'));
        if(questoes.length < 2) return Swal.fire('Aviso', 'Poucas questões para embaralhar.', 'info');
        questoes.sort(() => Math.random() - 0.5); questoes.forEach(q => container.appendChild(q)); window.renumerarQuestoes(); window.salvarRascunhoLocal();
        Swal.fire({icon: 'success', title: 'Questões Embaralhadas!', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500});
    };

    window.embaralharAlternativasQuestao = function(qid) {
        const list = document.getElementById(`alt-list-${qid}`); if(!list) return;
        const lis = Array.from(list.querySelectorAll('li'));
        lis.sort(() => Math.random() - 0.5);
        const addBtn = list.nextElementSibling;
        lis.forEach(li => list.appendChild(li)); 
        window.recalcularLetras(qid); window.salvarRascunhoLocal();
    };

    window.ordenarPorTipo = function() {
        const container = document.getElementById('prova-content'); const questoes = Array.from(container.querySelectorAll('.question-item'));
        if(questoes.length < 2) return;
        const ordem = { 'multipla': 1, 'associacao': 2, 'ordenacao': 3, 'vf': 4, 'aberta': 5 };
        questoes.sort((a, b) => ordem[a.dataset.qtype] - ordem[b.dataset.qtype]);
        questoes.forEach(q => container.appendChild(q)); window.renumerarQuestoes(); window.salvarRascunhoLocal();
        Swal.fire({icon: 'success', title: 'Agrupadas por Tipo!', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500});
    };

    window.openModal = (id) => { document.getElementById(id).style.display = 'flex'; };
    window.closeModals = () => { document.querySelectorAll('.modal').forEach(m => m.style.display = 'none'); document.getElementById('smartPasteInput').value = ''; }
    window.abrirModalSmartPaste = function() { window.openModal('modalSmartPaste'); }
    window.abrirModalPromptsIA = function() { window.openModal('modalPromptsIA'); }

    // --- CÓPIA INTELIGENTE DOS PROMPTS ---
    window.copiarPrompt = function(id) { 
        let texto = document.getElementById(id).innerText; 
        // Fallback de segurança se o navegador sumir com as quebras
        if (!texto.includes('\n')) texto = document.getElementById(id).textContent;
        
        let disciplina = document.getElementById('campoDisciplina').innerText.trim();
        if(disciplina) { texto = texto.replace(/\[INSERIR TEMA AQUI\]/g, disciplina); }
        navigator.clipboard.writeText(texto).then(() => { Swal.fire({icon: 'success', title: 'Prompt Copiado!', text: `O tema '${disciplina}' já foi adicionado! Cole no ChatGPT ou Gemini.`, toast: true, position: 'top-end', showConfirmButton: false, timer: 3000}); }); 
    }

    // --- SMART PASTE PARSER INTELIGENTE (VERSÃO DESGRUDADORA) ---
    window.processarSmartPaste = function() {
        const rawText = document.getElementById('smartPasteInput').value;
        if(!rawText.trim()) return Swal.fire('Aviso', 'Cole algum texto primeiro!', 'warning');

        // Limpar o texto e padronizar quebras de linha
        let text = rawText.replace(/\r\n/g, '\n');
        
        // Dividir inicialmente por quebras de linha duplas (blocos naturais)
        let blocks = text.split(/\n\s*\n+/);

        // Backup de segurança: Se veio tudo junto, tenta dividir baseando-se na numeração (1., 2., Questão 1...)
        if (blocks.length === 1 || blocks.length <= 2) {
            const regexQuebraOpcional = /(?=\n\s*(?:Questão\s+)?\d+[\)\.-]\s)/gi;
            const subBlocks = text.split(regexQuebraOpcional);
            if (subBlocks.length > blocks.length) {
                blocks = subBlocks;
            }
        }

        let countAdicionadas = 0;
        let processedItems = [];

        // Expressões regulares
        const isAlt = (line) => /^\*?\s*[a-eA-E][\)\.-]\s/.test(line);
        const isVF = (line) => /^\(\s*[vVfF\* ]{1,3}\s*\)/.test(line);

        // Lógica linha por linha que desgruda as questões
        blocks.forEach(block => {
            let lines = block.split('\n');
            let currentItem = { enunciado: [], alternativas: [], afirmacoes: [] };
            
            for(let i=0; i<lines.length; i++) {
                let line = lines[i].trim();
                if(!line) continue; 

                // Limpa numeração do inicio do bloco para ficar polido
                if (currentItem.enunciado.length === 0 && currentItem.alternativas.length === 0 && currentItem.afirmacoes.length === 0) {
                    line = line.replace(/^(?:\*?\*?(?:Questão\s+)?\d+[\)\.-]\s*\*?\*?\s*)+/i, '').trim();
                }

                if (isAlt(line)) {
                    currentItem.alternativas.push(line);
                } else if (isVF(line)) {
                    currentItem.afirmacoes.push(line);
                } else {
                    if (currentItem.alternativas.length > 0 || currentItem.afirmacoes.length > 0) {
                        processedItems.push(currentItem);
                        line = line.replace(/^(?:\*?\*?(?:Questão\s+)?\d+[\)\.-]\s*\*?\*?\s*)+/i, '').trim();
                        currentItem = { enunciado: [line], alternativas: [], afirmacoes: [] };
                    } else {
                        currentItem.enunciado.push(line);
                    }
                }
            }
            if (currentItem.enunciado.length > 0 || currentItem.alternativas.length > 0 || currentItem.afirmacoes.length > 0) {
                processedItems.push(currentItem);
            }
        });

        processedItems.forEach(item => {
            let enunciadoStr = item.enunciado.join('<br><br>');
            let corretaLetra = null;

            if (item.afirmacoes.length > 0) {
                let vfMatches = [];
                let respostasVF = [];
                
                item.afirmacoes.forEach(vfLine => {
                    const vfRegex = /^\(\s*([vVfF\* ]{1,3})\s*\)\s*([\s\S]*)$/;
                    let match = vfRegex.exec(vfLine);
                    if(match) {
                        let letraResposta = match[1].replace(/[\* ]/g, '').toUpperCase();
                        if (letraResposta !== 'V' && letraResposta !== 'F') letraResposta = 'F';
                        vfMatches.push(match[2].trim());
                        respostasVF.push(letraResposta);
                    }
                });

                let sequenciaCorreta = respostasVF.join(' - ');
                let alternativasGeradas = [sequenciaCorreta];
                let tentativas = 0;
                while(alternativasGeradas.length < 5 && tentativas < 50) {
                    let seqFalsa = respostasVF.map(() => Math.random() > 0.5 ? 'V' : 'F').join(' - ');
                    if(!alternativasGeradas.includes(seqFalsa)) alternativasGeradas.push(seqFalsa);
                    tentativas++;
                }
                alternativasGeradas.sort(() => Math.random() - 0.5);
                let letrasAlt = ['A', 'B', 'C', 'D', 'E'];
                let indexCorreta = alternativasGeradas.indexOf(sequenciaCorreta);
                corretaLetra = letrasAlt[indexCorreta];

                window.addQuestion('vf', { enunciado: enunciadoStr, afirmacoes: vfMatches, alternativas: alternativasGeradas, correta: corretaLetra }); 
                countAdicionadas++;
            }
            else if (item.alternativas.length > 0) {
                let altsProcessadas = [];
                item.alternativas.forEach(altLine => {
                    const altRegex = /^\*?\s*([a-eA-E])[\)\.-]\s*([\s\S]*)$/;
                    let match = altRegex.exec(altLine);
                    if(match) {
                        let isCorrect = altLine.includes('*');
                        let letraLimpa = match[1].toUpperCase();
                        if(isCorrect) corretaLetra = letraLimpa;
                        altsProcessadas.push(match[2].trim());
                    } else {
                        altsProcessadas.push(altLine);
                    }
                });
                
                window.addQuestion('multipla', { enunciado: enunciadoStr, alternativas: altsProcessadas, correta: corretaLetra }); 
                countAdicionadas++;
            }
            else {
                if (enunciadoStr.length > 180 && !enunciadoStr.includes('?')) {
                    const textBlock = document.createElement('div'); 
                    textBlock.className = 'question-block text-block'; 
                    textBlock.innerHTML = `<div class="edit-controls"><button class="ctrl-btn btn-drag"><i class="fas fa-grip-vertical"></i></button><button class="ctrl-btn btn-del" onclick="window.removerBloco(this)"><i class="fas fa-trash"></i></button></div><div contenteditable="true" style="text-align: justify; padding: 14px; font-style: italic; font-family: 'Times New Roman', serif; font-size: 1em; color: #334155; border-left: 3px solid #94a3b8; background: #f8fafc;">${enunciadoStr}</div>`; 
                    document.getElementById('prova-content').appendChild(textBlock);
                    countAdicionadas++;
                } else {
                    window.addQuestion('aberta', { enunciado: enunciadoStr }); 
                    countAdicionadas++;
                }
            }
        });

        if(countAdicionadas > 0) { 
            window.atualizarContadores();
            Swal.fire({icon: 'success', title: `${countAdicionadas} Questões Geradas!`, toast: true, position: 'top-end', showConfirmButton: false, timer: 2500}); 
        } else {
            Swal.fire('Erro', 'Não foi possível formatar o texto. Verifique as quebras de linha.', 'error');
        }
        window.closeModals();
    }
    
    // --- REDIMENSIONAMENTO DE IMAGEM COM COMPRESSÃO (CANVAS) ---
    window.solicitarImagem = function(qid) { window.currentImageTargetId = qid; document.getElementById('imageUploadInput').click(); }
    document.getElementById('imageUploadInput').addEventListener('change', function(e) { 
        const file = e.target.files[0]; if(!file || !window.currentImageTargetId) return; 
        const reader = new FileReader(); 
        reader.onload = function(ev) { 
            const img = new Image();
            img.onload = function() {
                // Comprimir imagem para evitar travar o localStorage
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800; // Limite de largura para a prova
                let width = img.width; let height = img.height;
                if (width > MAX_WIDTH) { height = Math.round((height * MAX_WIDTH) / width); width = MAX_WIDTH; }
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8); // 80% qualidade

                const imgHtml = `<div class="mt-4 text-center relative group img-wrapper" style="display:inline-block; width:100%; page-break-inside: avoid;"><div class="hide-on-print absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition z-10"><button class="bg-blue-500 hover:bg-blue-600 text-white rounded w-8 h-8 flex items-center justify-center shadow" onclick="window.redimensionarImagem(this, 10)" title="Aumentar Imagem"><i class="fas fa-search-plus"></i></button><button class="bg-blue-500 hover:bg-blue-600 text-white rounded w-8 h-8 flex items-center justify-center shadow" onclick="window.redimensionarImagem(this, -10)" title="Diminuir Imagem"><i class="fas fa-search-minus"></i></button><button class="bg-red-500 hover:bg-red-600 text-white rounded w-8 h-8 flex items-center justify-center shadow" onclick="this.closest('.img-wrapper').remove(); window.salvarRascunhoLocal();" title="Remover Imagem"><i class="fas fa-trash"></i></button></div><img src="${compressedDataUrl}" style="width: 50%; max-width: 100%; margin: 0 auto; border: 1px solid #cbd5e1; padding: 4px; border-radius: 6px; transition: width 0.2s;"></div>`; 
                const qBlock = document.querySelector(`.question-item[data-qid="${window.currentImageTargetId}"] .enunciado-area`); 
                if(qBlock) { qBlock.insertAdjacentHTML('beforeend', imgHtml); window.salvarRascunhoLocal(); } 
            }
            img.src = ev.target.result;
        }; 
        reader.readAsDataURL(file); this.value = ''; 
    });
    window.redimensionarImagem = function(btn, delta) { const img = btn.closest('.img-wrapper').querySelector('img'); let currentWidth = parseInt(img.style.width) || 50; currentWidth += delta; if(currentWidth < 10) currentWidth = 100; if(currentWidth > 100) currentWidth = 100; img.style.width = currentWidth + '%'; window.salvarRascunhoLocal(); }

    // --- GESTÃO DE LINHAS NAS DISCURSIVAS ---
    window.modificarLinhas = function(qid, delta) { 
        const container = document.getElementById(`linhas-container-${qid}`); 
        if(!container) return; 
        if(delta > 0) { 
            container.insertAdjacentHTML('beforeend', '<hr style="border-bottom-style: ' + (container.dataset.lineType || 'solid') + ';">'); 
        } else { 
            const hrs = container.querySelectorAll('hr'); 
            if(hrs.length > 1) hrs[hrs.length - 1].remove(); 
        } 
        window.salvarRascunhoLocal(); 
    }

    // --- GESTÃO DINÂMICA DE ALTERNATIVAS E V/F ---
    window.gerarAlternativasHTML = function(idStr, arrTextos) { 
        const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']; 
        let html = `<ul class="alternativas" id="alt-list-${idStr}">`; 
        arrTextos.forEach((texto, index) => { 
            if(index < 10) { 
                html += `<li id="li-q${idStr}-${letras[index]}" data-letra="${letras[index]}" class="group pr-8"><input type="radio" name="q${idStr}" value="${letras[index]}" class="mark-correct hide-on-print" onchange="window.setCorrectAnswer('${idStr}', '${letras[index]}')"><span contenteditable="true" class="w-full inline-block">${texto}</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="window.removerAlternativa(this, '${idStr}')" title="Excluir Alternativa"><i class="fas fa-times"></i></button></li>`; 
            } 
        }); 
        return html + `</ul><button class="hide-on-print text-[10px] font-bold text-blue-500 hover:text-blue-700 mt-2 flex items-center gap-1 bg-blue-50 px-2 py-1 rounded ml-8" onclick="window.adicionarAlternativa('${idStr}')"><i class="fas fa-plus"></i> Adicionar Alternativa</button>`; 
    }

    window.removerAlternativa = function(btn, qid) { const li = btn.closest('li'); li.remove(); window.recalcularLetras(qid); window.salvarRascunhoLocal(); }
    
    window.adicionarAlternativa = function(qid) { 
        const list = document.getElementById(`alt-list-${qid}`); if(!list) return; 
        const currentCount = list.querySelectorAll('li').length; 
        const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']; 
        if(currentCount >= 10) return Swal.fire('Aviso', 'Limite máximo de 10 alternativas.', 'warning'); 
        const novaLetra = letras[currentCount]; const li = document.createElement('li'); 
        li.id = `li-q${qid}-${novaLetra}`; li.dataset.letra = novaLetra; li.className = "group pr-8"; 
        li.innerHTML = `<input type="radio" name="q${qid}" value="${novaLetra}" class="mark-correct hide-on-print" onchange="window.setCorrectAnswer('${qid}', '${novaLetra}')"><span contenteditable="true" class="w-full inline-block">Nova alternativa...</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="window.removerAlternativa(this, '${qid}')" title="Excluir Alternativa"><i class="fas fa-times"></i></button>`; 
        list.appendChild(li); window.recalcularLetras(qid); window.salvarRascunhoLocal(); 
    }
    
    window.recalcularLetras = function(qid) { 
        const list = document.getElementById(`alt-list-${qid}`); if(!list) return; 
        const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']; 
        const lis = list.querySelectorAll('li'); 
        lis.forEach((li, idx) => { 
            const letra = letras[idx]; li.id = `li-q${qid}-${letra}`; li.dataset.letra = letra; 
            const radio = li.querySelector('input'); radio.value = letra; 
        }); 
        if(window.correctAnswers[qid]) { const stillExists = Array.from(lis).some(li => li.dataset.letra === window.correctAnswers[qid]); if(!stillExists) { delete window.correctAnswers[qid]; document.querySelectorAll(`[id^="li-q${qid}-"]`).forEach(el => el.classList.remove('is-correct')); } } 
        window.atualizarGabaritoSeExistir(); 
    }

    window.addTextoLivre = function() { const block = document.createElement('div'); block.className = 'question-block text-block'; block.innerHTML = `<div class="edit-controls flex-wrap justify-end" style="width: 150px;"><button class="ctrl-btn btn-drag"><i class="fas fa-grip-vertical"></i></button><button class="ctrl-btn btn-del" onclick="window.removerBloco(this)"><i class="fas fa-trash"></i></button></div><div contenteditable="true" style="text-align: justify; padding: 14px; font-style: italic; font-family: 'Times New Roman', serif; font-size: 1em; color: #334155; border-left: 3px solid #94a3b8; background: #f8fafc;">(Clique para inserir texto de apoio, poema ou leitura...)</div>`; document.getElementById('prova-content').appendChild(block); window.salvarRascunhoLocal(); }
    
    window.adicionarAfirmacaoVF = function(btn) { window.adicionarAfirmacaoDireto(btn.closest('.question-item').dataset.qid); }
    window.adicionarAfirmacaoDireto = function(qid) {
        const container = document.getElementById(`vf-list-${qid}`); if(!container) return; 
        const linha = document.createElement('div'); linha.className = 'vf-statement group relative pr-8'; 
        linha.innerHTML = `<span>( &nbsp; )</span> <span contenteditable="true" style="flex-grow: 1; border-bottom: 1px dotted #cbd5e1; padding-bottom: 2px;">Nova afirmação...</span> <button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button>`; 
        container.appendChild(linha); window.salvarRascunhoLocal(); 
    }

    // --- FUNÇÕES DE ASSOCIAÇÃO E ORDENAÇÃO ---
    window.addAssocItem = function(qid, col) {
        const container = document.getElementById(`assoc-${qid}`); if(!container) return;
        const list = container.querySelector(`.col-${col}`); if(!list) return;
        const div = document.createElement('div'); div.className = 'flex gap-2 items-start group relative pr-6';
        if(col === 'esq') {
            const num = list.querySelectorAll('.flex.gap-2').length + 1;
            div.innerHTML = `<b class="w-6 text-right">${num}.</b><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">Novo item...</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.recalcAssocNums('${qid}'); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button>`;
        } else {
            div.innerHTML = `<span>( &nbsp; )</span><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">Nova definição...</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button>`;
        }
        list.insertBefore(div, list.lastElementChild); window.salvarRascunhoLocal();
    }

    window.recalcAssocNums = function(qid) {
        const container = document.getElementById(`assoc-${qid}`); if(!container) return;
        const items = container.querySelectorAll('.col-esq .flex.gap-2');
        items.forEach((it, idx) => { const b = it.querySelector('b'); if(b) b.innerText = `${idx+1}.`; });
    }

    window.addOrdItem = function(qid) {
        const container = document.getElementById(`ord-${qid}`); if(!container) return;
        const div = document.createElement('div'); div.className = 'flex gap-2 items-start group relative pr-6';
        div.innerHTML = `<span>( &nbsp; )</span><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">Novo item...</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button>`;
        container.insertBefore(div, container.lastElementChild); window.salvarRascunhoLocal();
    }

    window.clonarQuestao = function(btn) { const blockOriginal = btn.closest('.question-item'); if(!blockOriginal) return; const clone = blockOriginal.cloneNode(true); clone.querySelectorAll('input[type="radio"]').forEach(r => r.checked = false); clone.querySelectorAll('.is-correct').forEach(el => el.classList.remove('is-correct')); blockOriginal.after(clone); window.renumerarQuestoes(); }
    
    window.atualizarPeso = function(qid, valor) { 
        window.questionWeights[qid] = parseFloat(valor)||0; 
        const disp = document.getElementById(`peso-disp-${qid}`);
        if(disp) disp.innerText = `(Valor: ${window.questionWeights[qid].toFixed(2)} pts)`;
        window.atualizarContadores(); 
    }

    window.renumerarQuestoes = function() { 
        let c = 0; const gab = {}; const pesos = {};
        document.querySelectorAll('.question-item').forEach(q => { 
            c++; const nId = c.toString(), oId = q.dataset.qid; 
            q.querySelector('.q-number').innerText = c + '.'; 
            q.dataset.qid = nId; 
            
            q.querySelectorAll('input[type="radio"]').forEach(r => { 
                r.name = `q${nId}`; 
                r.setAttribute('onchange', `window.setCorrectAnswer('${nId}', '${r.value}')`); 
                r.closest('li').id = `li-q${nId}-${r.value}`; 
            }); 
            
            const inputPeso = q.querySelector('.btn-config input');
            if(inputPeso) inputPeso.setAttribute('onchange', `window.atualizarPeso('${nId}', this.value)`);
            const btnImg = q.querySelector('.btn-img');
            if(btnImg) btnImg.setAttribute('onclick', `window.solicitarImagem('${nId}')`);
            const pesoDisp = q.querySelector('.peso-display');
            if(pesoDisp) pesoDisp.id = `peso-disp-${nId}`;
            
            const btnShuf = q.querySelector('button[title="Embaralhar Alternativas"]');
            if(btnShuf) btnShuf.setAttribute('onclick', `window.embaralharAlternativasQuestao('${nId}')`);

            if(q.dataset.qtype === 'aberta') {
                const btnEspelho = q.querySelector('.btn-top.bg-amber-50');
                if(btnEspelho) btnEspelho.setAttribute('onclick', `window.definirRespostaDiscursiva('${nId}')`);
                const preview = q.querySelector('.resposta-preview');
                if(preview) preview.id = `preview-disc-${nId}`;
                const btnAdd = q.querySelector('.linhas-abertas button[title="Adicionar Linha"]');
                if(btnAdd) btnAdd.setAttribute('onclick', `window.modificarLinhas('${nId}', 1)`);
                const btnRem = q.querySelector('.linhas-abertas button[title="Remover Linha"]');
                if(btnRem) btnRem.setAttribute('onclick', `window.modificarLinhas('${nId}', -1)`);
                const btnStyle = q.querySelector('.linhas-abertas button[title="Mudar Estilo da Linha"]');
                if(btnStyle) btnStyle.setAttribute('onclick', `window.mudarEstiloLinha('${nId}')`);
                const linhasContainer = q.querySelector('[id^="linhas-container-"]');
                if(linhasContainer) linhasContainer.id = `linhas-container-${nId}`;
            }

            if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(q.dataset.qtype)) {
                const altList = q.querySelector('.alternativas');
                if(altList) altList.id = `alt-list-${nId}`;
                const btnAddAlt = q.querySelector('button[title="Adicionar Alternativa"]');
                if(btnAddAlt) btnAddAlt.setAttribute('onclick', `window.adicionarAlternativa('${nId}')`);
            }

            if(q.dataset.qtype === 'vf') {
                const vfList = q.querySelector('.vf-container');
                if(vfList) vfList.id = `vf-list-${nId}`;
                const btnAddVf = q.querySelector('button[onclick^="window.adicionarAfirmacaoDireto"]');
                if(btnAddVf) btnAddVf.setAttribute('onclick', `window.adicionarAfirmacaoDireto('${nId}')`);
            }

            if(q.dataset.qtype === 'associacao') {
                const assocContainer = q.querySelector('.associacao-container');
                if(assocContainer) assocContainer.id = `assoc-${nId}`;
                const btnsAddAssoc = q.querySelectorAll(`button[onclick^="window.addAssocItem"]`);
                if(btnsAddAssoc.length > 0) {
                    btnsAddAssoc[0].setAttribute('onclick', `window.addAssocItem('${nId}', 'esq')`);
                    btnsAddAssoc[1].setAttribute('onclick', `window.addAssocItem('${nId}', 'dir')`);
                }
            }

            if(q.dataset.qtype === 'ordenacao') {
                const ordContainer = q.querySelector('.ordenacao-container');
                if(ordContainer) ordContainer.id = `ord-${nId}`;
                const btnAddOrd = q.querySelector(`button[onclick^="window.addOrdItem"]`);
                if(btnAddOrd) btnAddOrd.setAttribute('onclick', `window.addOrdItem('${nId}')`);
            }

            if(window.correctAnswers[oId]) gab[nId] = window.correctAnswers[oId]; 
            pesos[nId] = window.questionWeights[oId] !== undefined ? window.questionWeights[oId] : 1.0;
        }); 
        window.qCount = c; window.correctAnswers = gab; window.questionWeights = pesos;
        window.atualizarContadores(); window.atualizarGabaritoSeExistir(); 
    }

    window.addQuestion = function(type, data = null) {
        window.qCount++; const idStr = window.qCount.toString(); window.questionWeights[idStr] = data?.peso || 1.0; 
        const block = document.createElement('div'); block.className = 'question-block question-item'; block.dataset.qid = idStr; block.dataset.qtype = type; 
        if(data?.tema) block.dataset.tema = data.tema;

        let typeLabel = type === 'multipla' ? 'Objetiva' : (type === 'vf' ? 'V/F' : (type === 'associacao' ? 'Associação' : (type === 'ordenacao' ? 'Ordenação' : 'Discursiva')));
        
        let html = `<div class="question-type-badge hide-on-print">${typeLabel}</div><div class="edit-controls flex-wrap justify-end" style="width: 200px;"><div class="ctrl-btn btn-config" title="Pontuação"><i class="fas fa-star text-white"></i> <input type="number" step="0.01" value="${window.questionWeights[idStr].toFixed(2)}" onchange="window.atualizarPeso('${idStr}', this.value)"></div><button class="ctrl-btn btn-img" onclick="window.solicitarImagem('${idStr}')" title="Inserir Imagem"><i class="fas fa-camera"></i></button>`;
        
        if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(type)) {
            html += `<button class="ctrl-btn bg-violet-500" onclick="window.embaralharAlternativasQuestao('${idStr}')" title="Embaralhar Alternativas"><i class="fas fa-random"></i></button>`;
        }
        
        html += `<button class="ctrl-btn btn-clone" onclick="window.clonarQuestao(this)" title="Duplicar"><i class="fas fa-copy"></i></button><button class="ctrl-btn btn-drag" title="Mover"><i class="fas fa-grip-vertical text-slate-300"></i></button><button class="ctrl-btn btn-del" onclick="window.removerBloco(this)" title="Excluir"><i class="fas fa-trash"></i></button></div>`;
        
        html += `<div class="quest-content"><div style="display: flex; gap: 10px; align-items: baseline; margin-top: 8px;"><b class="q-number" style="min-width: 24px; font-family: 'Inter', Arial, sans-serif; font-size: 1.15em; color: #0f172a; font-weight: 900;">${window.qCount}.</b> <span class="peso-display" id="peso-disp-${idStr}">(Valor: ${window.questionWeights[idStr].toFixed(2)} pts)</span> <input type="text" class="hide-on-print bg-slate-50 border border-slate-200 text-slate-500 font-bold text-[10px] px-2 py-1 rounded outline-none w-24" placeholder="Tema/Tag..." value="${data?.tema || ''}" onchange="this.closest('.question-item').dataset.tema = this.value; window.salvarRascunhoLocal();"> <div class="enunciado-area" style="flex-grow: 1; text-align: justify;"><div contenteditable="true">${data?.enunciado || "Escreva o enunciado da questão aqui..."}</div></div></div>`;

        if (type === 'aberta') {
            block.dataset.respostaDiscursiva = data?.respostaDiscursiva || '';
            let numLinhas = data?.numLinhas || 4;
            let lineType = data?.lineType || 'solid';
            let hrsHtml = ''; for(let i=0; i<numLinhas; i++) hrsHtml += `<hr style="border-bottom-style: ${lineType};">`;
            
            html += `<div class="mt-3 pl-9 hide-on-print"><button class="btn-top !py-2 !px-4 bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100" onclick="window.definirRespostaDiscursiva('${idStr}')"><i class="fas fa-comment-dots"></i> Definir espelho da resposta</button><div class="text-xs text-slate-500 mt-2 resposta-preview" id="preview-disc-${idStr}">${data?.respostaDiscursiva ? '<b>Espelho:</b> ' + data.respostaDiscursiva : 'Nenhum espelho/resposta definido.'}</div></div><div class="linhas-abertas relative group"><div class="hide-on-print absolute -left-8 top-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition"><button class="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded w-6 h-6 flex items-center justify-center shadow-sm" onclick="window.modificarLinhas('${idStr}', 1)" title="Adicionar Linha"><i class="fas fa-plus text-[10px]"></i></button><button class="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded w-6 h-6 flex items-center justify-center shadow-sm" onclick="window.modificarLinhas('${idStr}', -1)" title="Remover Linha"><i class="fas fa-minus text-[10px]"></i></button><button class="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded w-6 h-6 flex items-center justify-center shadow-sm" onclick="window.mudarEstiloLinha('${idStr}')" title="Mudar Estilo da Linha"><i class="fas fa-border-style text-[10px]"></i></button></div><div id="linhas-container-${idStr}" data-line-type="${lineType}">${hrsHtml}</div></div>`;
        }
        else if (type === 'vf') {
            const afs = data?.afirmacoes || ["Afirmação 1", "Afirmação 2"]; html += `<div class="vf-container mt-4 mb-2 pl-9" id="vf-list-${idStr}">`;
            afs.forEach(txt => html += `<div class="vf-statement group relative pr-8"><span>( &nbsp;&nbsp;&nbsp; )</span> <span contenteditable="true" style="flex-grow: 1; border-bottom: 1px dotted transparent;">${txt}</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button></div>`);
            html += `</div><button class="hide-on-print text-[10px] font-bold text-emerald-500 hover:text-emerald-700 mb-4 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded ml-9" onclick="window.adicionarAfirmacaoDireto('${idStr}')"><i class="fas fa-plus"></i> Adicionar Afirmação</button><div contenteditable="true" style="font-family: Arial; font-size: 0.9em; margin-bottom: 8px; font-weight: bold; color: #334155;">A sequência correta é:</div>`; html += window.gerarAlternativasHTML(idStr, data?.alternativas || ['V - V', 'V - F', 'F - V', 'F - F', 'N.D.A']);
        }
        else if (type === 'associacao') {
            const itensEsq = data?.colunaEsq || ['Item 1', 'Item 2', 'Item 3'];
            const itensDir = data?.colunaDir || ['Definição A', 'Definição B', 'Definição C'];
            
            html += `<div class="associacao-container flex gap-6 mt-4 pl-9" id="assoc-${idStr}">`;
            html += `<div class="col-esq flex-1 space-y-2">`;
            itensEsq.forEach((txt, i) => html += `<div class="flex gap-2 items-start group relative pr-6"><b class="w-6 text-right">${i+1}.</b><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">${txt}</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.recalcAssocNums('${idStr}'); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button></div>`);
            html += `<button class="hide-on-print text-[10px] font-bold text-blue-500 mt-2 bg-blue-50 px-2 py-1 rounded" onclick="window.addAssocItem('${idStr}', 'esq')">+ Add Item</button></div>`;
            
            html += `<div class="col-dir flex-1 space-y-2">`;
            itensDir.forEach((txt, i) => html += `<div class="flex gap-2 items-start group relative pr-6"><span>( &nbsp; )</span><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">${txt}</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button></div>`);
            html += `<button class="hide-on-print text-[10px] font-bold text-blue-500 mt-2 bg-blue-50 px-2 py-1 rounded" onclick="window.addAssocItem('${idStr}', 'dir')">+ Add Item</button></div>`;
            html += `</div>`;
            html += `<div class="mt-4 pl-9"><b contenteditable="true">A sequência correta é:</b></div>`;
            html += window.gerarAlternativasHTML(idStr, data?.alternativas || ['1, 2, 3', '3, 2, 1', '2, 1, 3', '1, 3, 2', '3, 1, 2']);
        }
        else if (type === 'ordenacao') {
            const itens = data?.ordenacaoItems || ['Primeiro evento', 'Segundo evento', 'Terceiro evento'];
            html += `<div class="ordenacao-container space-y-2 mt-4 pl-9" id="ord-${idStr}">`;
            itens.forEach((txt, i) => html += `<div class="flex gap-2 items-start group relative pr-6"><span>( &nbsp; )</span><span contenteditable="true" class="flex-1 border-b border-dashed border-slate-300">${txt}</span><button class="hide-on-print text-slate-300 hover:text-red-500 text-xs absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition" onclick="this.parentElement.remove(); window.salvarRascunhoLocal();"><i class="fas fa-times"></i></button></div>`);
            html += `<button class="hide-on-print text-[10px] font-bold text-pink-500 mt-2 bg-pink-50 px-2 py-1 rounded" onclick="window.addOrdItem('${idStr}')">+ Add Item</button></div>`;
            html += `<div class="mt-4 pl-9"><b contenteditable="true">A sequência numérica correta é:</b></div>`;
            html += window.gerarAlternativasHTML(idStr, data?.alternativas || ['1, 2, 3', '3, 2, 1', '2, 1, 3', '1, 3, 2', '3, 1, 2']);
        }
        else if (type === 'multipla') {
            html += window.gerarAlternativasHTML(idStr, data?.alternativas || ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D', 'Alternativa E']);
        }
        
        html += `</div>`; block.innerHTML = html; document.getElementById('prova-content').appendChild(block);
        
        if(data?.correta && ['multipla', 'vf', 'associacao', 'ordenacao'].includes(type)) { setTimeout(() => { const radio = document.querySelector(`input[name="q${idStr}"][value="${data.correta}"]`); if(radio) { radio.checked = true; window.setCorrectAnswer(idStr, data.correta); } }, 50); }
        window.atualizarContadores(); window.atualizarGabaritoSeExistir(); window.salvarRascunhoLocal();
        
        // Re-iniciar Sortable se for o caso
        if(window.initSortable) window.initSortable();
    }

    window.removerBloco = function(btn) { const b = btn.closest('.question-block') || btn.closest('.page-break-block'); if(b.dataset && b.dataset.qid) { delete window.correctAnswers[b.dataset.qid]; delete window.questionWeights[b.dataset.qid]; } b.remove(); window.renumerarQuestoes(); window.atualizarContadores(); }
    window.setCorrectAnswer = function(qid, letra) { window.correctAnswers[qid] = letra; document.querySelectorAll(`[id^="li-q${qid}-"]`).forEach(li => li.classList.remove('is-correct')); const a = document.getElementById(`li-q${qid}-${letra}`); if(a) { a.classList.add('is-correct'); a.querySelector('input').checked = true; } window.atualizarGabaritoSeExistir(); window.salvarRascunhoLocal(); }

    window.atualizarGabaritoSeExistir = function() { if(document.getElementById('gabarito-area-top').innerHTML !== '') window.gerarGabaritoInteligente(); }
    window.gerarGabaritoInteligente = function () {
        const area = document.getElementById('gabarito-area-top'); const questoes = document.querySelectorAll('.question-item');
        let rowsHtml = ''; let hasAny = false; let hasDiscursiva = false;

        questoes.forEach(q => {
            const qid = q.dataset.qid; const tipo = q.dataset.qtype;
            if (['multipla', 'vf', 'associacao', 'ordenacao'].includes(tipo)) {
                hasAny = true; const correta = window.correctAnswers[qid];
                rowsHtml += `<div class="gabarito-row"><span>${String(qid).padStart(2, '0')}</span>`;
                const letrasPresentes = Array.from(q.querySelectorAll('.alternativas li')).map(li => li.dataset.letra);
                letrasPresentes.forEach(l => { rowsHtml += `<div class="bolinha ${(window.teacherMode && correta === l) ? 'marked-correct' : ''}">${l}</div>`; }); rowsHtml += `</div>`;
            }
            if (tipo === 'aberta') {
                hasAny = true; hasDiscursiva = true; const espelho = q.dataset.respostaDiscursiva || '';
                rowsHtml += `<div class="col-span-full border border-red-200 rounded-xl p-3 bg-red-50 shadow-sm discursiva-box"><div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:6px;"><div style="font-size: 10px; font-weight: 900; color:#991b1b;">Q${String(qid).padStart(2, '0')} — QUESTÃO DISCURSIVA</div><div style="display:flex; gap:6px; align-items:center;"><span class="bolinha bolinha-disc marcada-disc"></span><span class="bolinha bolinha-disc marcada-disc"></span><span class="bolinha bolinha-disc marcada-disc"></span></div></div><div style="font-size: 8px; line-height: 1.3; color:#7f1d1d; margin-bottom:4px; font-weight:700;">Esta é uma questão de escrever. A resposta deve ser corrigida manualmente pelo professor.</div><div style="font-size: 7px; line-height: 1.2; color:#64748b;">${window.teacherMode ? (espelho ? `<b style="color:#991b1b;">Espelho de resposta:</b> ${espelho}` : `<span style="font-style:italic;">Sem espelho de resposta cadastrado.</span>`) : `<span style="font-style:italic;">Resposta discursiva — correção manual.</span>`}</div></div>`;
            }
        });

        if (!hasAny) { area.innerHTML = ''; return Swal.fire('Aviso', 'A prova ainda não tem questões para gabarito.', 'info'); }

        area.innerHTML = `<style>.bolinha-disc { width: 18px; height: 18px; min-width: 18px; border-radius: 50%; border: 2px solid #dc2626; display: inline-flex; align-items: center; justify-content: center; background: #fff; } .marcada-disc { background: #dc2626; box-shadow: 0 0 0 2px #fecaca inset; } .discursiva-box { transition: all 0.2s ease; } .discursiva-box:hover { transform: scale(1.01); } .gabarito-observacao-discursiva { margin-top: 10px; padding: 8px 10px; border-left: 4px solid #dc2626; background: #fef2f2; color: #7f1d1d; font-size: 8px; border-radius: 6px; font-weight: 700; }</style><div class="gabarito-wrapper"><div class="omr-marker omr-tl"></div> <div class="omr-marker omr-tr"></div> <div class="omr-marker omr-bl"></div> <div class="omr-marker omr-br"></div><div class="edit-controls" style="display:flex; top:-20px; right:-10px;"><button class="ctrl-btn btn-del shadow-md" onclick="document.getElementById('gabarito-area-top').innerHTML=''"><i class="fas fa-trash"></i> Remover</button></div><div class="gabarito-header-flex"><div class="gabarito-info"><div class="gabarito-title">CARTÃO RESPOSTA ${window.teacherMode ? '<span class="text-green-600">(CHAVE MESTRE)</span>' : ''}</div><div class="gabarito-aluno-info">ALUNO(A): <span class="font-normal text-slate-800">_____________________________________</span><br>TURMA: <span class="font-normal text-slate-800">______________</span></div></div><div class="gabarito-instructions"><div style="font-weight:900; border-bottom:1px solid #cbd5e1; margin-bottom: 6px; padding-bottom:4px; font-size:9px;">INSTRUÇÕES:</div><div style="margin-bottom: 4px;">Preencha a bolinha totalmente.</div><div style="margin-bottom: 4px;">Questões discursivas devem ser respondidas escrevendo.</div><div style="display:flex; align-items:center; gap:8px; margin-top:6px; font-weight:bold;">Certo: <span class="ex-bolinha" style="background:#0f172a;"></span> Errado: <span class="ex-bolinha text-center" style="font-size:10px; line-height:10px;">x</span></div></div><div class="gabarito-qr-container text-slate-300"><i class="fas fa-qrcode text-4xl mb-1"></i><span>CÓDIGO OMR</span></div></div>${hasDiscursiva ? `<div class="gabarito-observacao-discursiva"><i class="fas fa-pen"></i> As questões marcadas em vermelho são discursivas e exigem resposta escrita.</div>` : ''}<div class="gabarito-grid">${rowsHtml}</div></div>`;
    };
    
    window.toggleTeacherMode = function() { window.teacherMode = !window.teacherMode; const btn = document.getElementById('btn-teacher'); if(window.teacherMode) { btn.classList.add('active-toggle'); btn.innerHTML = '<i class="fas fa-eye-slash w-6 text-center text-white"></i> Esconder Respostas'; } else { btn.classList.remove('active-toggle'); btn.innerHTML = '<i class="fas fa-eye w-6 text-center text-emerald-400"></i> Mostrar Respostas'; } window.atualizarGabaritoSeExistir(); }

    window.definirRespostaDiscursiva = async function(qid) {
        const bloco = document.querySelector(`.question-item[data-qid="${qid}"]`); if(!bloco) return;
        const valorAtual = bloco.dataset.respostaDiscursiva || '';
        const res = await Swal.fire({ title: `Espelho da Questão ${qid}`, input: 'textarea', inputValue: valorAtual, inputLabel: 'Digite a resposta esperada, critérios de correção ou observações', inputPlaceholder: 'Ex: Espera-se que o aluno cite...', inputAttributes: { rows: 8 }, showCancelButton: true, confirmButtonText: 'Salvar espelho', cancelButtonText: 'Cancelar' });
        if(res.isConfirmed) { bloco.dataset.respostaDiscursiva = res.value || ''; const prev = document.getElementById(`preview-disc-${qid}`); if(prev) { prev.innerHTML = res.value ? `<b>Espelho:</b> ${res.value}` : 'Nenhum espelho/resposta definido.'; } window.salvarRascunhoLocal(); }
    };

    window.filtrarVisualizacaoLote = function(tipoSelecionado) {
        document.querySelectorAll('.btn-filtro-tipo').forEach(btn => {
            if(btn.dataset.tipo === tipoSelecionado) btn.classList.add('ativo');
            else btn.classList.remove('ativo');
        });

        const paginas = document.querySelectorAll('#modelos-gerados-container .a4-page');
        paginas.forEach(page => {
            if(tipoSelecionado === 'TODOS') {
                page.style.display = 'block';
            } else {
                page.style.display = page.dataset.tipo === tipoSelecionado ? 'block' : 'none';
            }
        });
    };

    window.iniciarGeracaoEmLote = async function() {
        const qtQuestoes = document.querySelectorAll('#prova-content .question-item').length;
        if(qtQuestoes === 0) return Swal.fire('Aviso', 'Crie as questões da sua prova base primeiro.', 'warning');

        const { value: formValues } = await Swal.fire({
            title: '<i class="fas fa-magic text-purple-600 mb-2"></i><br>Automação de Lote',
            html: `<div class="text-left text-sm mb-5 text-slate-500 font-medium">Gere cópias em branco com QR Code e variações embaralhadas.</div>
                   <div class="text-left mb-1 font-bold text-xs text-slate-600 uppercase">Quantidade de Provas:</div>
                   <input type="number" id="swal-qtd" class="w-full p-4 border border-slate-300 rounded-xl mb-4 font-black text-slate-700 outline-none focus:border-purple-500 shadow-sm" value="30" min="1">
                   <div class="text-left mb-1 font-bold text-xs text-slate-600 uppercase">Variações:</div>
                   <select id="swal-tipos" class="w-full p-4 border border-slate-300 rounded-xl mb-4 font-black text-slate-700 outline-none focus:border-purple-500 shadow-sm">
                       <option value="1">1 Tipo (Prova Padrão)</option>
                       <option value="2">2 Tipos Embaralhados (A, B)</option>
                       <option value="3">3 Tipos Embaralhados (A, B, C)</option>
                       <option value="4">4 Tipos Embaralhados (A, B, C, D)</option>
                   </select>
                   <label class="flex items-center gap-2 text-sm font-medium text-slate-700 mt-2"><input type="checkbox" id="swal-salvar-lote" checked>Salvar pacote gerado no meu arquivo</label>`,
            focusConfirm: false, confirmButtonText: 'Gerar Provas', confirmButtonColor: '#9333ea', showCancelButton: true, cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const numTipos = document.getElementById('swal-tipos').value;
                const salvarLote = document.getElementById('swal-salvar-lote').checked;
                const qtd = document.getElementById('swal-qtd').value;
                if(!qtd || qtd < 1) { Swal.showValidationMessage('Insira uma quantidade válida!'); return false; }
                return { tipos: parseInt(numTipos), salvarLote, qtd: parseInt(qtd) };
            }
        });

        if (!formValues) return;
        
        let alunos = [];
        for(let i=0; i<formValues.qtd; i++) alunos.push(""); // blank students

        Swal.fire({ title: 'Processando Lote...', html: '<b>1.</b> Permutando questões...<br><b>2.</b> Gerando provas...<br><b>3.</b> Preparando Gabaritos...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        
        const dadosMaster = [];
        document.querySelectorAll('#prova-content > div').forEach(el => {
            if(el.classList.contains('text-block')) { const txtNode = el.querySelector('div[contenteditable]'); if(txtNode) dadosMaster.push({ isQuestao: false, tipo: 'texto', html: txtNode.innerHTML }); } 
            else if (el.classList.contains('page-break-block')) { dadosMaster.push({ isQuestao: false, tipo: 'page-break' }); }
            else if (el.classList.contains('question-item')) {
                const qid = el.dataset.qid; const tipo = el.dataset.qtype; const enunciado = el.querySelector('.enunciado-area > div').innerHTML; const peso = window.questionWeights[qid]; const correta = window.correctAnswers[qid]; const tema = el.dataset.tema || '';
                let alternativas = []; let afirmacoes = []; let colunaEsq = []; let colunaDir = []; let ordenacaoItems = [];
                
                if(tipo === 'vf') { el.querySelectorAll('.vf-statement span[contenteditable]').forEach(s => afirmacoes.push(s.innerHTML)); }
                if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(tipo)) { const letras = ['A','B','C','D','E','F','G','H','I','J']; el.querySelectorAll('.alternativas li').forEach((li, idx) => { alternativas.push({ texto: li.querySelector('span[contenteditable]').innerHTML, isCorrect: li.dataset.letra === correta }); }); }
                if(tipo === 'associacao') { el.querySelectorAll(`.col-esq .flex.gap-2 span[contenteditable]`).forEach(s => colunaEsq.push(s.innerHTML)); el.querySelectorAll(`.col-dir .flex.gap-2 span[contenteditable]`).forEach(s => colunaDir.push(s.innerHTML)); }
                if(tipo === 'ordenacao') { el.querySelectorAll(`.ordenacao-container .flex.gap-2 span[contenteditable]`).forEach(s => ordenacaoItems.push(s.innerHTML)); }
                
                let numLinhas = 4; if(tipo === 'aberta') { numLinhas = el.querySelectorAll('.linhas-abertas hr').length; }
                let lineType = el.querySelector('.linhas-abertas')?.dataset.lineType || 'solid';
                dadosMaster.push({ isQuestao: true, tipo, tema, enunciado, peso, alternativas, afirmacoes, correta, respostaDiscursiva: el.dataset.respostaDiscursiva || '', numLinhas, lineType, colunaEsq, colunaDir, ordenacaoItems });
            }
        });

        const letrasTipo = ['A', 'B', 'C', 'D']; const colecaoModelos = {}; const dicionarioGabaritosDeTodosTipos = {}; 
        
        for(let i=0; i<formValues.tipos; i++) {
            let mod = JSON.parse(JSON.stringify(dadosMaster));
            if(i > 0) {
                const estru = mod.filter(q => !q.isQuestao); const aval = mod.filter(q => q.isQuestao);
                aval.sort(() => Math.random() - 0.5); mod = [...estru, ...aval];
                mod.forEach(q => { if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(q.tipo)) q.alternativas.sort(() => Math.random() - 0.5); });
            }
            colecaoModelos[letrasTipo[i]] = mod; dicionarioGabaritosDeTodosTipos[letrasTipo[i]] = {}; 
        }

        document.getElementById('documento-prova').style.display = 'none'; document.querySelector('.quick-add-bar').style.display = 'none'; document.getElementById('editorTopbar').style.display = 'none'; document.getElementById('mainSidebar').style.display = 'none'; document.getElementById('viewerTopbar').style.display = 'flex';
        const container = document.getElementById('modelos-gerados-container'); container.innerHTML = ''; container.style.display = 'block';

        let tIdx = 0; const idGerado = 'PROVA_' + new Date().getTime(); const tituloProva = document.getElementById('campoTituloProva').innerText.replace(/\n/g, '');

        let cssColunasAtuais = '';
        if(window.colunasAtuais === 2) cssColunasAtuais = 'colunas-2';
        if(window.colunasAtuais === 3) cssColunasAtuais = 'colunas-3';

        alunos.forEach((alunoNome, indexAluno) => {
            const tipoDoAluno = letrasTipo[tIdx]; const questoesDoAluno = colecaoModelos[tipoDoAluno];
            const page = document.createElement('div'); page.className = 'a4-page';
            
            // Repassar espaçamento para as páginas geradas
            let espAtual = 'normal';
            if(document.getElementById('documento-prova').classList.contains('espacamento-compacto')) espAtual = 'compacto';
            if(document.getElementById('documento-prova').classList.contains('espacamento-amplo')) espAtual = 'amplo';
            page.classList.add(`espacamento-${espAtual}`);

            page.dataset.tipo = tipoDoAluno; 
            
            const hc = document.getElementById('header-prova').cloneNode(true); 
            hc.querySelectorAll('[contenteditable]').forEach(el => el.setAttribute('contenteditable', 'true'));
            
            const sn = hc.querySelector('#campoNomeAluno'); 
            if(sn) { sn.innerHTML = alunoNome === "" ? "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;" : alunoNome; sn.classList.remove('editable-field'); sn.classList.add('print-field'); sn.style.fontWeight = '900'; }
            const st = hc.querySelector('#campoTurma'); 
            if(st) { st.innerText = "         "; st.classList.remove('editable-field'); st.classList.add('print-field'); }
            const cb = hc.querySelector('#campoBimestre');
            if(cb) { cb.classList.remove('editable-field'); cb.classList.add('print-field'); }
            const ch = hc.querySelector('#campoCargaHoraria');
            if(ch) { ch.classList.remove('editable-field'); ch.classList.add('print-field'); }
            
            const hs = document.createElement('div'); hs.className = 'header-section'; hs.appendChild(hc); hs.appendChild(document.getElementById('titulo-container').cloneNode(true)); hs.querySelector('#titulo-container h3').innerText += ` - TIPO ${tipoDoAluno}`; if(document.getElementById('instrucoes-prova')) hs.appendChild(document.getElementById('instrucoes-prova').cloneNode(true)); hs.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable')); page.appendChild(hs);

            const bodySec = document.createElement('div'); bodySec.className = 'prova-body'; 
            if(cssColunasAtuais) bodySec.classList.add(cssColunasAtuais);
            bodySec.style.fontSize = window.baseFontSize + 'pt';

            const gabaritoDesteAluno = {}; let numQ = 0;
            
            questoesDoAluno.forEach(q => {
                if(!q.isQuestao) {
                    if(q.tipo === 'texto') { const b = document.createElement('div'); b.className = 'question-block border-none'; b.innerHTML = `<div style="text-align: justify; padding: 10px; font-style: italic;">${q.html}</div>`; bodySec.appendChild(b); } 
                    else if(q.tipo === 'page-break') { const b = document.createElement('div'); b.className = 'page-break-block'; b.innerHTML = `<div class="break-line"></div>`; bodySec.appendChild(b); } 
                } else {
                    numQ++; const b = document.createElement('div'); b.className = 'question-block border-none';
                    let h = `<div style="display:flex;gap:10px; margin-top:8px;"><b style="min-width:24px; font-size:1.15em;">${numQ}.</b><div style="flex-grow:1; text-align:justify;">${q.enunciado}</div></div>`;
                    
                    if(q.tipo === 'aberta') {
                        let hrsHtml = ''; for(let c=0; c<(q.numLinhas || 4); c++) hrsHtml += `<hr style="border-bottom-style: ${q.lineType || 'solid'};">`;
                        h += `<div class="linhas-abertas">${hrsHtml}</div>`;
                        gabaritoDesteAluno[numQ.toString()] = { tipo: 'aberta', resposta: q.respostaDiscursiva || '', correcaoManual: true };
                    }
                    else if(['multipla', 'vf', 'associacao', 'ordenacao'].includes(q.tipo)) {
                        const lAlt = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']; 
                        
                        if(q.tipo === 'vf') { h += `<div class="mt-4 mb-4 pl-9">`; q.afirmacoes.forEach(txt => { h += `<div style="display:flex; gap:10px; margin-bottom:8px;"><span>( &nbsp;&nbsp;&nbsp; )</span> <span>${txt}</span></div>`; }); h += `</div><div style="font-weight: bold; margin-bottom: 8px;">A sequência correta é:</div>`; }
                        else if(q.tipo === 'associacao') {
                            h += `<div style="display:flex; gap:24px; margin-top:16px; padding-left:36px; margin-bottom:16px;"><div style="flex:1;">`;
                            q.colunaEsq.forEach((txt, i) => h += `<div style="margin-bottom:8px;"><b>${i+1}.</b> ${txt}</div>`);
                            h += `</div><div style="flex:1;">`;
                            q.colunaDir.forEach((txt, i) => h += `<div style="margin-bottom:8px;">( &nbsp; ) ${txt}</div>`);
                            h += `</div></div><div style="font-weight: bold; margin-bottom: 8px;">A sequência correta é:</div>`;
                        }
                        else if (q.tipo === 'ordenacao') {
                            h += `<div class="mt-4 mb-4 pl-9 space-y-2">`;
                            q.ordenacaoItems.forEach(txt => h += `<div style="display:flex; gap:10px; margin-bottom:8px;"><span>( &nbsp;&nbsp;&nbsp; )</span> <span>${txt}</span></div>`);
                            h += `</div><div style="font-weight: bold; margin-bottom: 8px;">A sequência correta é:</div>`;
                        }

                        h += `<ul style="list-style:none; padding-left:0; margin-top:12px;">`;
                        q.alternativas.forEach((alt, idx) => { 
                            if(alt.isCorrect) { gabaritoDesteAluno[numQ.toString()] = { tipo: q.tipo, resposta: lAlt[idx] }; } 
                            h += `<li style="position:relative; padding-left:30px; margin-bottom:8px;"><span style="position:absolute; left:0; font-weight:bold;">${lAlt[idx]})</span><span>${alt.texto}</span></li>`; 
                        }); 
                        h += `</ul>`;
                    }
                    b.innerHTML = h; bodySec.appendChild(b);
                }
            });

            if(Object.keys(dicionarioGabaritosDeTodosTipos[tipoDoAluno]).length === 0) { dicionarioGabaritosDeTodosTipos[tipoDoAluno] = gabaritoDesteAluno; }

            const isANP = document.getElementById('tipoDocumentoSelect').value === 'anp';

            if(Object.keys(gabaritoDesteAluno).length > 0 && !isANP) {
                const gabDiv = document.createElement('div'); let rh = ''; const tc = Math.ceil(Math.max(Object.keys(gabaritoDesteAluno).length, 10) / 5) * 5;
                for(let i = 1; i <= tc; i++) { 
                    rh += `<div class="gabarito-row"><span>${i.toString().padStart(2, '0')}</span>`; 
                    const qData = gabaritoDesteAluno[i.toString()];
                    let qtLetras = 5;
                    if(qData && questoesDoAluno[i-1] && questoesDoAluno[i-1].alternativas) qtLetras = questoesDoAluno[i-1].alternativas.length;
                    const letrasExibir = ['A','B','C','D','E','F','G','H','I','J'].slice(0, qtLetras);
                    letrasExibir.forEach(l => { rh += `<div class="bolinha">${l}</div>`; }); 
                    rh += `</div>`; 
                }
                
                const strAluno = `BRANCO_${indexAluno}`;
                const qrDataText = encodeURIComponent(`${idGerado}|||${tipoDoAluno}|||SEM_TURMA|||${strAluno}`); 
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${qrDataText}&margin=0`;
                
                gabDiv.innerHTML = `<div class="gabarito-wrapper"><div class="omr-marker omr-tl"></div> <div class="omr-marker omr-tr"></div> <div class="omr-marker omr-bl"></div> <div class="omr-marker omr-br"></div><div class="gabarito-header-flex"><div class="gabarito-info"><div class="gabarito-title">CARTÃO RESPOSTA - TIPO ${tipoDoAluno}</div><div class="gabarito-aluno-info">ALUNO(A): <span class="font-normal text-black">${alunoNome === "" ? "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;" : alunoNome}</span><br>TURMA: <span class="font-normal text-black">_______________</span></div></div><div class="gabarito-instructions"><div style="font-weight:900; border-bottom:1px solid #cbd5e1; margin-bottom: 6px; padding-bottom:4px; font-size:9px;">INSTRUÇÕES:</div><div style="margin-bottom: 4px;">Preencha a bolinha totalmente.</div><div style="margin-bottom: 4px;">Questões discursivas devem ser respondidas escrevendo.</div><div style="display:flex; align-items:center; gap:8px; margin-top:6px; font-weight:bold;">Certo: <span class="ex-bolinha" style="background:#0f172a;"></span> Errado: <span class="ex-bolinha text-center" style="font-size:10px; line-height:10px;">x</span></div></div><div class="gabarito-qr-container"><img src="${qrUrl}" alt="QR OMR"></div></div><div class="gabarito-grid">${rh}</div></div>`;
                page.appendChild(gabDiv);
            }
            page.appendChild(bodySec); container.appendChild(page); tIdx++; if(tIdx >= formValues.tipos) tIdx = 0; 
        });

        // GERAÇÃO DO GABARITO DO PROFESSOR
        for(let tipo in dicionarioGabaritosDeTodosTipos) {
            const pageProf = document.createElement('div');
            pageProf.className = 'a4-page';
            pageProf.dataset.tipo = "GABARITO"; 
            
            let htmlProf = `
                <div style="border: 2px solid #000; padding: 20px; text-align: center; margin-bottom: 30px; background: #f8fafc; border-radius: 8px;">
                    <h2 style="margin: 0; font-size: 20pt; font-weight: 900; color: #0f172a;">GABARITO DO PROFESSOR</h2>
                    <h3 style="margin: 10px 0 0 0; font-size: 16pt; color: #3b82f6;">PROVA TIPO ${tipo}</h3>
                    <p style="margin: 10px 0 0 0; font-size: 11pt; color: #475569;">${tituloProva}</p>
                </div>
                <table class="gabarito-prof-table">
                    <thead>
                        <tr>
                            <th style="width: 15%;">Questão</th>
                            <th>Resposta / Espelho Discursivo</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            const chavesDesteTipo = dicionarioGabaritosDeTodosTipos[tipo];
            const chavesOrdenadas = Object.keys(chavesDesteTipo).sort((a,b) => parseInt(a) - parseInt(b));
            
            chavesOrdenadas.forEach(numQ => {
                const dadosQ = chavesDesteTipo[numQ];
                htmlProf += `<tr><td class="col-resp">${numQ}</td><td style="text-align: left; padding-left: 15px;">`;
                
                if(dadosQ.tipo === 'aberta') {
                    htmlProf += `<span style="color: #991b1b; font-weight: bold; font-size: 10pt;">[DISCURSIVA]</span><br><span style="font-size: 10pt;">${dadosQ.resposta || '<i>Sem espelho definido. A correção é manual.</i>'}</span>`;
                } else {
                    htmlProf += `<span class="col-resp" style="color: #1d4ed8;">${dadosQ.resposta || '?'}</span>`;
                }
                
                htmlProf += `</td></tr>`;
            });

            htmlProf += `</tbody></table>`;
            pageProf.innerHTML = htmlProf;
            container.appendChild(pageProf);
        }

        const containerFiltros = document.getElementById('filtros-lote-tipos');
        let botoesHtml = `<button class="btn-filtro-tipo ativo" data-tipo="TODOS" onclick="window.filtrarVisualizacaoLote('TODOS')">Visualizar Todos</button>`;
        for(let i=0; i<formValues.tipos; i++) {
            botoesHtml += `<button class="btn-filtro-tipo" data-tipo="${letrasTipo[i]}" onclick="window.filtrarVisualizacaoLote('${letrasTipo[i]}')">Só Tipo ${letrasTipo[i]}</button>`;
        }
        botoesHtml += `<button class="btn-filtro-tipo" data-tipo="GABARITO" onclick="window.filtrarVisualizacaoLote('GABARITO')">Só Gabaritos (Professor)</button>`;
        containerFiltros.innerHTML = botoesHtml;

        window.gabaritoAtualParaSalvar = dicionarioGabaritosDeTodosTipos; window.tituloGabaritoAtual = tituloProva;
        if(formValues.salvarLote) { window.salvarProvaCompleta(true, colecaoModelos); }
        Swal.fire({icon: 'success', title: 'Lote Concluído!', html: `<b class="text-purple-600 text-lg">${alunos.length}</b> provas geradas com sucesso.<br>As folhas de gabarito para o professor foram adicionadas ao final do documento!<br><br><b>Dica:</b> Use as abas no topo para imprimir os tipos separadamente e salvar em PDF!`, confirmButtonColor: '#9333ea'});
    }

    window.voltarParaEdicao = function() { 
        document.getElementById('modelos-gerados-container').style.display = 'none'; 
        document.getElementById('modelos-gerados-container').innerHTML = ''; 
        document.getElementById('viewerTopbar').style.display = 'none'; 
        document.getElementById('editorTopbar').style.display = 'flex'; 
        document.getElementById('mainSidebar').style.display = 'flex'; 
        document.getElementById('documento-prova').style.display = 'block'; 
        document.querySelector('.quick-add-bar').style.display = 'flex';
        const containerFiltros = document.getElementById('filtros-lote-tipos');
        if(containerFiltros) containerFiltros.innerHTML = '';
    }

    // Inicialização da ordenação Drag and Drop (SortableJS)
    window.initSortable = function() {
        const container = document.getElementById('prova-content');
        if(window.sortableInstance) window.sortableInstance.destroy();
        window.sortableInstance = new Sortable(container, {
            animation: 150,
            handle: '.btn-drag',
            ghostClass: 'sortable-ghost',
            onEnd: function (evt) {
                window.renumerarQuestoes();
                window.salvarRascunhoLocal();
            }
        });
    };

    // Chamar initSortable assim que a página carregar
    document.addEventListener("DOMContentLoaded", function() {
        window.initSortable();
    });
