
    const btnTheme = document.getElementById('btnTheme');
    const metaThemeColor = document.getElementById('meta-theme-color'); // QoL Theme Meta

    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        btnTheme.innerHTML = '☀️ Claro';
        if(metaThemeColor) metaThemeColor.content = '#1e272e';
    }
    btnTheme.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        if(document.body.classList.contains('dark-mode')) {
            localStorage.setItem('theme', 'dark');
            btnTheme.innerHTML = '☀️ Claro';
            if(metaThemeColor) metaThemeColor.content = '#1e272e';
        } else {
            localStorage.setItem('theme', 'light');
            btnTheme.innerHTML = '🌙 Escuro';
            if(metaThemeColor) metaThemeColor.content = '#f5f6fa';
        }
    });

    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
    import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
    import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, addDoc, getDocs, getDocsFromCache, query, where, orderBy, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
    import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";
 // IMPORTAÇÃO CORRETA
import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const storage = getStorage(app);
    let db;
    try {
        db = initializeFirestore(app, { localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()}) });
    } catch(e) { db = getFirestore(app); }

    let feriadosNacionais = {};
    window.dadosPastasMemoria = {}; 
    window.editandoDocId = null;    
    let isAppInitialized = false;

    // --- FUNÇÃO DE DATA BLINDADA ---
    function createSafeDate(dateStr) { 
        if (!dateStr) return new Date(); 
        const parts = dateStr.split('-'); 
        if (parts.length === 3) return new Date(parts[0], parts[1] - 1, parts[2]); 
        return new Date();
    }
    
    function parseDateBR(str) { 
        if (!str) return new Date();
        const parts = str.split('/'); 
        if (parts.length === 3) return new Date(parts[2], parts[1] - 1, parts[0]); 
        return new Date();
    }

    function updateOnlineStatus() {
        const barraRede = document.getElementById('status-rede');
        if(navigator.onLine) {
            barraRede.innerHTML = "🟢 ONLINE - Sincronizado";
            barraRede.className = "status-api";
            if(isAppInitialized && document.getElementById('aba-pastas').classList.contains('active')) window.carregarPastas();
        } else {
            barraRede.innerHTML = "🔴 OFFLINE - Modo Local";
            barraRede.className = "status-offline";
            showToast("Modo Offline Ativado", "error");
        }
    }
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    window.mudarAba = function(id) {
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(id).classList.add('active');
        event.currentTarget.classList.add('active');
        // Ao mudar de aba, sobe a tela levemente se já tiver rolado para baixo do menu
        if (window.scrollY > 200) window.scrollTo({ top: 0, behavior: 'smooth' }); 
    };

    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = type === 'success' ? '✅ ' : type === 'warning' ? '⚠️ ' : type === 'error' ? '❌ ' : 'ℹ️ ';
        toast.innerHTML = icon + message;
        
        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
    }

    onAuthStateChanged(auth, (user) => {
        document.getElementById('loading-screen').style.display = 'none';
        updateOnlineStatus(); 
        if (user) {
            document.getElementById('auth-wrapper').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            document.getElementById('status-user').innerHTML = `👤 ${user.email}`;
            if(!isAppInitialized) { inicializarApp(); isAppInitialized = true; }
        } else {
            document.getElementById('auth-wrapper').style.display = 'flex';
            document.getElementById('app-container').style.display = 'none';
        }
    });

    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        document.getElementById('auth-msg').innerText = "A autenticar...";
        setPersistence(auth, browserLocalPersistence).then(() => {
            return signInWithEmailAndPassword(auth, document.getElementById('emailInput').value, document.getElementById('passInput').value);
        }).catch(err => { document.getElementById('auth-msg').innerText = "Erro: Dados incorretos ou sem rede."; });
    });
    
    document.getElementById('btnRegister').addEventListener('click', () => {
        const email = document.getElementById('emailInput').value;
        const pass = document.getElementById('passInput').value;
        if(pass.length < 6) { document.getElementById('auth-msg').innerText = "Mínimo 6 caracteres."; return; }
        createUserWithEmailAndPassword(auth, email, pass).then(() => showToast("Registado!", "success")).catch(e => document.getElementById('auth-msg').innerText = "Erro: " + e.message);
    });

    document.getElementById('btnLogout').addEventListener('click', () => {
        signOut(auth).then(() => { showToast('Sessão terminada.', 'success'); isAppInitialized = false; });
    });

    // --- QoL: BOTÕES DE DATAS RÁPIDAS ---
    window.preencherDatasRapidas = function(diasExtra) {
        let hoje = new Date();
        let dataFim = new Date();
        dataFim.setDate(hoje.getDate() + diasExtra);

        // Formata para YYYY-MM-DD
        const strHoje = hoje.toISOString().split('T')[0];
        const strFim = dataFim.toISOString().split('T')[0];

        document.getElementById('dataInicio').value = strHoje;
        document.getElementById('dataFim').value = strFim;
        
        salvarRascunhoLocal();
        // Remove avisos de erro caso existam
        document.getElementById('dataInicio').classList.remove('input-error');
        document.getElementById('dataFim').classList.remove('input-error');
    }

    // --- QoL: CONFIRMAÇÃO PARA LIMPAR TUDO ---
    window.confirmarLimpeza = function() {
        if(confirm("⚠️ Tem a certeza que deseja limpar TODOS os dados digitados?\n\nOs registos que você já salvou no Histórico NÃO serão apagados.")) {
            cancelarEdicao();
        }
    }

    async function inicializarApp() {
        window.editandoDocId = null;
        document.getElementById('aviso-edicao').style.display = 'none';
        document.getElementById('btnGerarTudo').innerHTML = '🚀 Gerar e Salvar Documentos';
        
        carregarRascunhoLocal();
        if(!document.getElementById('dataInicio').value) {
            const hoje = new Date();
            document.getElementById('dataInicio').value = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
        }
        
        // AUTO-PREENCHER DATA FIM
        document.getElementById('dataInicio').addEventListener('blur', (e) => {
            let dFim = document.getElementById('dataFim');
            if(!dFim.value) { dFim.value = e.target.value; salvarRascunhoLocal(); dFim.classList.remove('input-error');}
        });

        document.querySelectorAll('.auto-save').forEach(el => {
            el.addEventListener('input', (e) => {
                salvarRascunhoLocal();
                // QoL: Ao digitar num campo com erro, limpa o fundo vermelho automaticamente
                e.target.classList.remove('input-error'); 
            });
            el.addEventListener('change', (e) => {
                salvarRascunhoLocal();
                e.target.classList.remove('input-error');
            });
        });

        // --- QoL: AUTO-AJUSTE NAS TEXTAREAS ---
        document.querySelectorAll('textarea').forEach(el => {
            el.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
            });
            // Aciona o ajuste inicial caso haja texto do rascunho
            setTimeout(() => {
                if(el.value) {
                    el.style.height = 'auto';
                    el.style.height = (el.scrollHeight) + 'px';
                }
            }, 100);
        });

        function filtrarHistorico() {
            const valMes = document.getElementById('filtroMesHist').value;
            const valStatus = document.getElementById('filtroStatus').value;
            const valEvid = document.getElementById('filtroEvidencia').value;
            const termoBusca = document.getElementById('inputBusca').value.toLowerCase();
            
            document.querySelectorAll('.pasta-card').forEach(card => {
                const docId = card.getAttribute('data-id');
                const pasta = window.dadosPastasMemoria[docId];
                let mostrar = true;

                if (!pasta) return;

                if (termoBusca && !(card.getAttribute('data-search') || '').includes(termoBusca)) mostrar = false;

                if (valMes) {
                    const [ano, mes] = valMes.split('-');
                    let dataRef = pasta.dataInicioOrig ? createSafeDate(pasta.dataInicioOrig) : pasta.timestamp.toDate();
                    if (dataRef.getFullYear() != ano || (dataRef.getMonth() + 1) != parseInt(mes)) mostrar = false;
                }

                if (valStatus !== 'todos') {
                    if (valStatus === 'pendente_ass' && pasta.fotoUrl) mostrar = false;
                    if (valStatus === 'assinado' && !pasta.fotoUrl) mostrar = false;
                }

                if (valEvid !== 'todos') {
                    if (valEvid === 'pendente_evid' && pasta.fotoEvidenciaUrl) mostrar = false;
                    if (valEvid === 'com_evid' && !pasta.fotoEvidenciaUrl) mostrar = false;
                }

                card.style.display = mostrar ? 'block' : 'none';
            });
        }

        document.getElementById('filtroMesHist').addEventListener('change', filtrarHistorico);
        document.getElementById('filtroStatus').addEventListener('change', filtrarHistorico);
        document.getElementById('filtroEvidencia').addEventListener('change', filtrarHistorico);
        document.getElementById('inputBusca').addEventListener('keyup', filtrarHistorico);

        document.getElementById('btnImprimirMes').addEventListener('click', () => {
            let htmlCompleto = "";
            let temRegistros = false;

            const arrayPastas = Object.values(window.dadosPastasMemoria).sort((a, b) => {
                 let dA = a.dataInicioOrig ? createSafeDate(a.dataInicioOrig) : a.timestamp.toDate();
                 let dB = b.dataInicioOrig ? createSafeDate(b.dataInicioOrig) : b.timestamp.toDate();
                 return dA - dB;
            });

            // Só imprime o que está visível na tela pelos filtros
            document.querySelectorAll('.pasta-card').forEach(card => {
                if(card.style.display !== 'none') {
                    const docId = card.getAttribute('data-id');
                    const dados = window.dadosPastasMemoria[docId];
                    if(dados) {
                        temRegistros = true;
                        let met = [];
                        if(dados.envios && dados.envios.video) met.push("Videoaula");
                        if(dados.envios && dados.envios.impressa) met.push("Impressa");
                        if(dados.envios && dados.envios.wpp) met.push("WhatsApp");
                        if(dados.envios && dados.envios.outro) met.push(dados.envios.outro);
                        let metodologiaStr = met.length > 0 ? met.join(", ") : "_______";

                        let strDatasAulas = dados.datas || []; 
                        
                        let dataFimGlobal = dados.dataFimOrig;
                        if (!dataFimGlobal && strDatasAulas.length > 0) {
                            dataFimGlobal = strDatasAulas[strDatasAulas.length - 1].split('/').reverse().join('-');
                        }
                        
                        let dtRecebimento = createSafeDate(dataFimGlobal);
                        let periodoText = strDatasAulas.length > 1 ? `${strDatasAulas[0]} a ${strDatasAulas[strDatasAulas.length-1]}` : (strDatasAulas[0] || "");

                        htmlCompleto += gerarParDocumentoHTML(dados, periodoText, dtRecebimento.toLocaleDateString('pt-BR'), null, metodologiaStr);
                    }
                }
            });

            if (!temRegistros) {
                showToast("Nenhum documento encontrado para imprimir.", "error");
                return;
            }

            const container = document.getElementById('documentos-gerados');
            container.innerHTML = htmlCompleto;
            document.getElementById('resultado-container').style.display = 'block';
            
            document.querySelector('.tabs-nav button').click(); 
            showToast("Preparando impressão de lote...", "info");

            setTimeout(() => { 
                document.body.classList.remove('print-fichas', 'print-protocolo', 'print-relatorio');
                window.print(); 
            }, 300);
        });

        document.getElementById('btnGerarTudo').addEventListener('click', processarGeracao);
        document.getElementById('btnRelatorio').addEventListener('click', imprimirRelatorio);
        document.getElementById('btnExportarCSV').addEventListener('click', exportarCSV);

        document.getElementById('btnImpFichas').addEventListener('click', () => imprimir('fichas'));
        document.getElementById('btnImpProtocolo').addEventListener('click', () => imprimir('protocolo'));
        window.addEventListener('afterprint', () => { document.body.classList.remove('print-fichas', 'print-protocolo', 'print-relatorio'); });

        try {
            const res = await fetch(`https://brasilapi.com.br/api/feriados/v1/${new Date().getFullYear()}`);
            if (res.ok) { const dados = await res.json(); dados.forEach(f => feriadosNacionais[f.date] = f.name); }
        } catch (e) { console.warn("Feriados offline."); }
    }

    function salvarRascunhoLocal() {
        let rascunho = {};
        document.querySelectorAll('.auto-save').forEach(el => { rascunho[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value; });
        localStorage.setItem('rascunho_aula', JSON.stringify(rascunho));
    }

    function carregarRascunhoLocal() {
        let salvo = localStorage.getItem('rascunho_aula');
        if(salvo) {
            let rascunho = JSON.parse(salvo);
            Object.keys(rascunho).forEach(id => {
                let el = document.getElementById(id);
                if(el) { if(el.type === 'checkbox' || el.type === 'radio') el.checked = rascunho[id]; else el.value = rascunho[id]; }
            });
        }
    }

function gerarParDocumentoHTML(dados, dataFormatada, dataPrevista, alertaFeriado, metodologiaStr) {
    let tempoCalculado = `${dados.qtdAulas * 50} min`;
    let cargaHorariaMerge = `${dados.qtdAulas} h/a<br>(${tempoCalculado})`;

    let dIniOrig = dados.dataInicioOrig;
    let dFimOrig = dados.dataFimOrig;

    let dtIniStr = dIniOrig ? dIniOrig.split('-').reverse().join('/') : dataFormatada;
    let dtFimStr = dFimOrig ? dFimOrig.split('-').reverse().join('/') : dataFormatada;

    const blocoAssinatura = dados.tipoAssinatura === 'digital' 
        ? `<div class="assinaturas"><div class="ass-digital"><b>✅ ASSINADO DIGITALMENTE POR:</b>${dados.professor || 'Professor(a)'}<br><span style="font-size:10px; color:#7f8fa6;">Autenticado pela Plataforma</span></div><div class="ass-digital"><b>✅ VISTO ELETRÔNICO:</b>Coordenação Pedagógica<br><span style="font-size:10px; color:#7f8fa6;">EE Almeida Sardinha</span></div></div>`
        : `<div class="assinaturas"><div class="ass-manual"><br>Assinatura do Professor</div><div class="ass-manual"><br>Visto da Coordenação</div></div>`;

    let fichaHTML = `
    <div class="apenas-ficha ficha-oficial">
        <div class="ficha-cabecalho">
            <div class="logo-box"><img src="../Assets/Imagens/secretaria.jpg" alt="Secretaria" onerror="this.style.display='none'"></div>
            <div class="titulo-box"><h4>SECRETARIA DA EDUCAÇÃO DO TOCANTINS</h4><h5>ESCOLA ESTADUAL ALMEIDA SARDINHA</h5><h3>ACOMPANHAMENTO DE AULAS NÃO PRESENCIAIS</h3>${alertaFeriado ? `<span style="color:red; font-weight:bold; font-size: 13px;">[FERIADO NACIONAL: ${alertaFeriado}]</span>` : ''}</div>
            <div class="logo-box"><img src="../Assets/Imagens/sardinha.jpg" alt="Escola" onerror="this.style.display='none'"></div>
        </div>
        <table class="tabela-ficha">
            <tr><td colspan="2"><b>Professor(a):</b> ${dados.professor || '__________________'}</td><td colspan="2"><b>C. Curricular:</b> ${dados.componente || '__________________'}</td></tr>
            <tr><td colspan="2"><b>Turma:</b> ${dados.turma || '________'}</td><td><b>Aulas na Semana:</b> ${dados.aulasSemana}</td><td><b>Tempo Estimado:</b> ${tempoCalculado}</td></tr>
            <tr><td colspan="2" style="background: #f8f9fa;"><b>Data de Início:</b> ${dtIniStr}</td><td colspan="2" style="background: #f8f9fa;"><b>Data de Término:</b> ${dtFimStr}</td></tr>
            <tr><td colspan="2"><b>Campo de Atuação:</b> ${dados.campo || '---'}</td><td colspan="2"><b>Cód. Habilidade:</b> ${dados.habilidade || '---'}</td></tr>
            <tr><td colspan="4"><b>Objeto do Conhecimento:</b> ${dados.objeto || '---'}</td></tr>
            <tr><td colspan="4" style="background: #f8f9fa;"><b>Temática da Aula:</b> ${dados.tematica || '---'}</td></tr>
            <tr><td colspan="4"><b>Desenvolvimento:</b><div class="texto-longo">${dados.desenvolvimento || '---'}</div></td></tr>
            <tr><td colspan="2"><b>Metodologia / Envio:</b> ${metodologiaStr}</td><td colspan="2"><b>Retorno:</b> ${dados.retorno || '---'}</td></tr>
        </table>
        ${blocoAssinatura}
    </div>`;

    let linhasAlunos = '';
    
    for(let a = 1; a <= dados.qtdAlunos; a++) {
        let dataFixa = dataFormatada; 
        
        linhasAlunos += `<tr>
            <td style="width: 10%;">${dados.componente}</td>
            <td style="width: 10%;">${metodologiaStr}</td>
            <td class="assinatura-linha" style="width: 28%; padding: 12px 5px !important;">
                <small>Data: ${dataFixa}</small><br>
                <b>${a}.</b> ___________________________
            </td>
            <td class="assinatura-linha" style="width: 28%; padding: 12px 5px !important;">
                <small>Previsto: ${dataPrevista}</small><br>
                <b>${a}.</b> ___________________________
            </td>
            <td style="width: 8%; font-size: 9px;">${cargaHorariaMerge}</td>
            <td style="width: 8%;">${dataFixa}</td>
            <td style="width: 4%;"></td>
            <td style="width: 4%;">${dados.turma}</td>
        </tr>`;
    }

    let protocoloHTML = `
    <div class="apenas-protocolo protocolo-wrapper">
        <div class="protocolo-header">
            <div class="header-bloco" style="text-align: left;"><img src="../Assets/Imagens/secretaria.jpg" alt="Logo" class="logo-img" onerror="this.style.display='none'"><div style="font-weight: bold;">SEC. EDUCAÇÃO<br>TOCANTINS</div></div>
            <div class="header-bloco" style="text-align: right;"><div>EE ALMEIDA SARDINHA<br>RUA B, S/N - 63 34391222</div><img src="../Assets/Imagens/sardinha.jpg" alt="Logo" class="logo-img" onerror="this.style.display='none'"></div>
        </div>
        <div class="protocolo-titulo">PROTOCOLO DE ACOMPANHAMENTO DE ENTREGA/RECEBIMENTO DAS AULAS NÃO PRESENCIAIS</div>
        <div class="table-responsive">
            <table class="protocolo-table" style="table-layout: fixed; width: 100%;">
                <thead>
                    <tr>
                        <th style="width: 10%;">C. CURRICULAR</th>
                        <th style="width: 10%;">METODOLOGIA</th>
                        <th style="width: 28%; background-color: #e2e2e2 !important;">ENTREGA (Retirada)</th>
                        <th style="width: 28%; background-color: #e2e2e2 !important;">RECEBIMENTO (Devolução)</th>
                        <th style="width: 8%;">H/AULA</th>
                        <th style="width: 8%;">DATA AULA</th>
                        <th style="width: 4%;">NOTA</th>
                        <th style="width: 4%;">TURMA</th>
                    </tr>
                </thead>
                <tbody>${linhasAlunos}</tbody>
            </table>
        </div>
    </div>`;

    return `<div class="conjunto-documento">${fichaHTML}${protocoloHTML}</div>`;
}

function renderizarDocumentosTela(dados, strDatasAulas, metodologiaStr, isReimpressao = false) {
        const container = document.getElementById('documentos-gerados');
        container.innerHTML = ''; 

        let dataFimGlobal = dados.dataFimOrig || (strDatasAulas.length > 0 ? strDatasAulas[strDatasAulas.length - 1].split('/').reverse().join('-') : null);
        let dtRecebimento = createSafeDate(dataFimGlobal);

        let periodoText = strDatasAulas.length > 1 ? `${strDatasAulas[0]} a ${strDatasAulas[strDatasAulas.length-1]}` : (strDatasAulas[0] || "");
        
        container.innerHTML += gerarParDocumentoHTML(dados, periodoText, dtRecebimento.toLocaleDateString('pt-BR'), null, metodologiaStr);

        document.getElementById('resultado-container').style.display = 'block';
        if(!isReimpressao) {
            setTimeout(() => { document.getElementById('resultado-container').scrollIntoView({ behavior: 'smooth' }); }, 150);
        }
    }

    async function processarGeracao() {
        const prof = document.getElementById('professor').value;
        const comp = document.getElementById('componente').value;
        const turm = document.getElementById('turma').value;
        const dataInicioStr = document.getElementById('dataInicio').value;
        const dataFimStr = document.getElementById('dataFim').value;
        const qtdAlunos = parseInt(document.getElementById('qtdAlunos').value) || 30; 
        const qtdAulas = parseInt(document.getElementById('qtdAulas').value) || 2;
        const qtdAulasSemana = parseInt(document.getElementById('qtdAulasSemana').value) || 4;
        
        // --- QoL: VALIDAÇÃO COM DESTAQUE VISUAL (BORDAS VERMELHAS) ---
        let hasError = false;
        ['professor', 'componente', 'turma', 'dataInicio', 'dataFim'].forEach(id => {
            const el = document.getElementById(id);
            if (!el.value) { 
                el.classList.add('input-error'); 
                hasError = true; 
            } else {
                el.classList.remove('input-error');
            }
        });

        if(hasError) { 
            showToast("Preencha todos os campos obrigatórios em destaque (*).", "warning"); 
            return; 
        }

        if(qtdAulas > 10 || qtdAulasSemana > 10) {
            showToast("As aulas semanais/diárias não podem ser maiores que 10. Reveja os valores.", "error"); 
            return; 
        }

        const dataInicio = createSafeDate(dataInicioStr);
        const dataFim = createSafeDate(dataFimStr);
        
        if(dataFim < dataInicio) { 
            document.getElementById('dataFim').classList.add('input-error');
            showToast("A Data de Término não pode ser menor que a de Início.", "error"); 
            return; 
        }
        
        let met = [];
        if(document.getElementById('envioVideoaula').checked) met.push("Videoaula");
        if(document.getElementById('envioImpressa').checked) met.push("Impressa");
        if(document.getElementById('envioWhatsapp').checked) met.push("WhatsApp");
        if(document.getElementById('envioOutro').value) met.push(document.getElementById('envioOutro').value);
        let metodologiaStr = met.length > 0 ? met.join(", ") : "_______";

        const dtIniFmtStr = dataInicioStr.split('-').reverse().join('/');
        const dtFimFmtStr = dataFimStr.split('-').reverse().join('/');
        
        let strDatasAulas = (dataInicioStr === dataFimStr) ? [dtIniFmtStr] : [dtIniFmtStr, dtFimFmtStr];

        const dadosCompletos = {
            professor: prof, componente: comp, turma: turm,
            campo: document.getElementById('campo').value || "", habilidade: document.getElementById('habilidade').value || "",
            objeto: document.getElementById('objeto').value || "", 
            qtdAlunos: qtdAlunos,
            qtdAulas: qtdAulas, aulasSemana: qtdAulasSemana,
            tematica: document.getElementById('tematica').value || "", desenvolvimento: document.getElementById('desenvolvimento').value || "",
            retorno: document.getElementById('retorno').value || "", tipoAssinatura: document.getElementById('tipoAssinatura').value,
            tipoPlanejamento: "semanal",
            dataInicioOrig: dataInicioStr, dataFimOrig: dataFimStr,
            envios: { video: document.getElementById('envioVideoaula').checked, impressa: document.getElementById('envioImpressa').checked, wpp: document.getElementById('envioWhatsapp').checked, outro: document.getElementById('envioOutro').value || "" }
        };

        renderizarDocumentosTela(dadosCompletos, strDatasAulas, metodologiaStr, false);
        
        const payloadDB = { ...dadosCompletos, uid: auth.currentUser.uid, datas: strDatasAulas, timestamp: new Date() };

        try {
            if(window.editandoDocId) {
                await updateDoc(doc(db, "pastas_protocolos", window.editandoDocId), payloadDB);
                showToast(navigator.onLine ? "Atualizado na Nuvem!" : "Atualizado Localmente (Offline)", "success"); 
                window.cancelarEdicao(); 
            } else {
                payloadDB.fotoUrl = null; 
                payloadDB.fotoEvidenciaUrl = null; 
                await addDoc(collection(db, "pastas_protocolos"), payloadDB);
                showToast(navigator.onLine ? "Salvo na Nuvem!" : "Salvo Localmente (Offline)", "success");
            }
            if (document.getElementById('aba-pastas').classList.contains('active') || window.editandoDocId) window.carregarPastas();
        } catch(e) { 
            console.error(e);
            showToast("Erro ao salvar", "error"); 
        }
    }

    window.regerarVisualizacao = function(docId) {
        const p = window.dadosPastasMemoria[docId];
        if(!p) return;
        let met = [];
        if(p.envios && p.envios.video) met.push("Videoaula"); if(p.envios && p.envios.impressa) met.push("Impressa");
        if(p.envios && p.envios.wpp) met.push("WhatsApp"); if(p.envios && p.envios.outro) met.push(p.envios.outro);
        renderizarDocumentosTela(p, p.datas || [], (met.length > 0 ? met.join(", ") : "_______"), true);
        document.querySelector('.tabs-nav button').click(); 
        setTimeout(() => { document.getElementById('resultado-container').scrollIntoView({ behavior: 'smooth' }); showToast("Documentos carregados!", "info"); }, 300);
    }

    window.imprimir = function(tipo) {
        document.body.classList.remove('print-fichas', 'print-protocolo', 'print-relatorio');
        if (tipo === 'fichas') { document.body.classList.add('print-fichas'); } else { document.body.classList.add('print-protocolo'); }
        setTimeout(() => { window.print(); }, 100);
    }

    window.imprimirRelatorio = function() {
        const container = document.getElementById('relatorio-container');
        const arrayPastas = Object.entries(window.dadosPastasMemoria).map(([id, dados]) => ({id, ...dados}));
        
        arrayPastas.sort((a, b) => a.timestamp.toDate() - b.timestamp.toDate());
        
        let linhas = '';
        arrayPastas.forEach(p => {
            const diasFaltam = 30 - Math.floor((new Date() - p.timestamp.toDate()) / (1000 * 60 * 60 * 24));
            const colorStatus = diasFaltam <= 7 ? "color: red; font-weight: bold;" : "";
            const safeDatas = p.datas || [];
            const periodoText = safeDatas.length > 1 ? `${safeDatas[0]} a ${safeDatas[safeDatas.length-1]}` : (safeDatas[0] || "");

            linhas += `<tr>
                <td style="padding: 8px; border: 1px solid #000;">${p.timestamp.toDate().toLocaleDateString('pt-BR')}</td>
                <td style="padding: 8px; border: 1px solid #000;">${p.componente || '-'}</td>
                <td style="padding: 8px; border: 1px solid #000;">${p.turma || '-'}</td>
                <td style="padding: 8px; border: 1px solid #000;">${p.tematica || '-'}</td>
                <td style="padding: 8px; border: 1px solid #000;">${periodoText}</td>
                <td style="padding: 8px; border: 1px solid #000; ${colorStatus}">Exclui em ${Math.max(0, diasFaltam)} dia(s)</td>
            </tr>`;
        });
        
        container.innerHTML = `
            <div style="font-family: Arial, sans-serif; color: #000; background: #fff; padding: 20px;">
                <h2 style="text-align:center; color:#192a56; margin-bottom: 20px;">Relatório de Backup: Aulas Não Presenciais</h2>
                <p style="text-align:center; margin-bottom: 20px; font-size: 13px;">Este relatório mostra todos os registos ativos. Lembre-se que eles são excluídos permanentemente 30 dias após a Data de Criação.</p>
                <table style="width:100%; border-collapse: collapse; font-size: 12px; text-align: center;">
                    <thead>
                        <tr style="background-color: #f1f2f6;">
                            <th style="padding: 10px; border: 1px solid #000;">Data Criação</th>
                            <th style="padding: 10px; border: 1px solid #000;">Componente</th>
                            <th style="padding: 10px; border: 1px solid #000;">Turma</th>
                            <th style="padding: 10px; border: 1px solid #000;">Temática (Resumo)</th>
                            <th style="padding: 10px; border: 1px solid #000;">Período da Aula</th>
                            <th style="padding: 10px; border: 1px solid #000;">Status/Expiração</th>
                        </tr>
                    </thead>
                    <tbody>${linhas.length > 0 ? linhas : '<tr><td colspan="6" style="text-align:center; padding:15px; border: 1px solid #000;">Nenhum registo ativo no momento.</td></tr>'}</tbody>
                </table>
            </div>
        `;
        
        document.body.classList.remove('print-fichas', 'print-protocolo');
        document.body.classList.add('print-relatorio');
        setTimeout(() => { 
            window.print(); 
            document.body.classList.remove('print-relatorio'); 
        }, 100);
    }

    window.exportarCSV = function() {
        const arrayPastas = Object.values(window.dadosPastasMemoria).sort((a, b) => a.timestamp.toDate() - b.timestamp.toDate());
        if (arrayPastas.length === 0) { showToast("Nenhum dado para exportar.", "warning"); return; }

        let csvContent = "Data_Criacao;Professor;Componente;Turma;Tematica;Periodo_Aula;Qtd_Alunos;Aulas_Semana;Status_Assinatura;Status_Evidencia\n";
        
        arrayPastas.forEach(p => {
            const safeDatas = p.datas || [];
            const periodoText = safeDatas.length > 1 ? `${safeDatas[0]} a ${safeDatas[safeDatas.length-1]}` : (safeDatas[0] || "");
            const dataCriacao = p.timestamp.toDate().toLocaleDateString('pt-BR');
            const statusAss = p.fotoUrl ? "Assinado" : "Pendente";
            const statusEvid = p.fotoEvidenciaUrl ? "Com Evidencia" : "Sem Evidencia";
            
            // Removemos os ponto-e-vírgulas dos textos para não quebrar a coluna do Excel
            const prof = (p.professor || '').replace(/;/g, ',');
            const comp = (p.componente || '').replace(/;/g, ',');
            const turma = (p.turma || '').replace(/;/g, ',');
            const tema = (p.tematica || '').replace(/;/g, ',');

            csvContent += `${dataCriacao};${prof};${comp};${turma};${tema};${periodoText};${p.qtdAlunos};${p.aulasSemana};${statusAss};${statusEvid}\n`;
        });

        // O \uFEFF força o Excel a reconhecer os acentos (UTF-8)
        const blob = new Blob(["\uFEFF"+csvContent], { type: 'text/csv;charset=utf-8;' }); 
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "Base_Aulas_ANP.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Planilha baixada com sucesso!", "success");
    }

    window.carregarPastas = async function() {
        const listaDiv = document.getElementById('lista-pastas'); listaDiv.innerHTML = '<p>A carregar base de dados...</p>';
        try {
            const q = query(collection(db, "pastas_protocolos"), where("uid", "==", auth.currentUser.uid), orderBy("timestamp", "desc"));
            let querySnapshot;
            
            if (!navigator.onLine) {
                try { querySnapshot = await getDocsFromCache(q); } 
                catch(e) { querySnapshot = await getDocs(q); }
            } else {
                querySnapshot = await getDocs(q);
            }
            
            listaDiv.innerHTML = ''; window.dadosPastasMemoria = {}; 
            
            if(querySnapshot.empty) { 
                listaDiv.innerHTML = '<p>Nenhum registo encontrado.</p>'; 
                document.getElementById('stat-total').innerText = 0;
                document.getElementById('stat-assinado').innerText = 0;
                document.getElementById('stat-pendente').innerText = 0;
                return; 
            }

            const hojeEmMs = new Date().getTime();
            const trintaDiasMs = 30 * 24 * 60 * 60 * 1000; 

            let contTotal = 0, contAssinado = 0, contPendente = 0, contDivergentes = 0;

            querySnapshot.forEach((docSnap) => {
                const pasta = docSnap.data(); 
                const docId = docSnap.id; 
                
                // 1. Auto-Deletar mais antigos que 30 dias
                const dataCriacaoMs = pasta.timestamp.toDate().getTime();
                if (hojeEmMs - dataCriacaoMs > trintaDiasMs) {
                    deleteDoc(doc(db, "pastas_protocolos", docId)).catch(e => console.warn("Erro ao auto-deletar", e));
                    return; 
                }

                // 2. Auto-Deletar/Limpar Registos Divergentes (> 10 aulas)
                if (parseInt(pasta.aulasSemana) > 10 || parseInt(pasta.qtdAulas) > 10) {
                    deleteDoc(doc(db, "pastas_protocolos", docId)).catch(e => console.warn("Erro ao deletar divergente", e));
                    contDivergentes++;
                    return;
                }

                // Conta para o Dashboard
                contTotal++;
                if(pasta.fotoUrl) contAssinado++; else contPendente++;

                const diasFaltam = 30 - Math.floor((hojeEmMs - dataCriacaoMs) / (1000 * 60 * 60 * 24));
                const corBadgeExpiracao = diasFaltam <= 7 ? "background:#ff4757; color:white; border: 1px solid #ff4757;" : "background:#f1f2f6; color:#7f8fa6; border: 1px solid #dcdde1;";
                const badgeExpiracao = `<span class="badge" style="margin-left: 8px; ${corBadgeExpiracao}">⏳ Exclui em ${diasFaltam} dia(s)</span>`;

                window.dadosPastasMemoria[docId] = pasta; 
                const safeDatas = pasta.datas || []; 

                const datasFmt = safeDatas.length > 1 ? `${safeDatas[0]} a ${safeDatas[safeDatas.length-1]}` : (safeDatas[0] || "");
                const badgeStatus = pasta.fotoUrl ? `<span class="badge badge-success">✅ Assinado</span>` : `<span class="badge badge-warning">⏳ Pendente Assinatura</span>`;
                const badgeEvidencia = pasta.fotoEvidenciaUrl ? `<span class="badge badge-success">✅ Evidência Salva</span>` : `<span class="badge badge-warning">⏳ Sem Evidência</span>`;
                const pendenteSync = docSnap.metadata.hasPendingWrites;
                const syncBadge = pendenteSync ? `<span class="badge badge-warning" style="background:#fff3cd; color:#d35400;">☁️⏳ Aguardando Rede</span>` : `<span class="badge badge-success" style="background:#e8f8f5; color:#27ae60;">☁️✅ Sincronizado</span>`;
                
                const card = document.createElement('div'); card.className = 'pasta-card'; card.setAttribute('data-search', `${pasta.componente} ${pasta.turma} ${pasta.tematica} ${datasFmt}`.toLowerCase()); card.setAttribute('data-id', docId);
                card.innerHTML = `<div class="pasta-header"><div><span class="pasta-titulo">📘 ${pasta.componente || 'S/ Matéria'} - Turma ${pasta.turma}</span><br><span class="pasta-data">🗓️ Gerado em: ${pasta.timestamp.toDate().toLocaleDateString()} ${badgeExpiracao}</span></div><div class="pasta-acoes">${syncBadge} ${badgeStatus} ${badgeEvidencia}<button class="btn-acao view" onclick="regerarVisualizacao('${docId}')">👁️ Reimprimir</button><button class="btn-acao" onclick="editarPasta('${docId}')">✏️ Editar</button><button class="btn-acao delete" onclick="excluirPasta('${docId}')">🗑️ Excluir</button></div></div><div class="pasta-detalhes"><b>📝 Temática:</b> ${pasta.tematica || '---'}<br><b>📅 Período:</b> ${datasFmt} | <b>👥 Alunos:</b> ${pasta.qtdAlunos}</div>
                ${pasta.fotoUrl ? `<button class="btn-ver-foto" onclick="window.open('${pasta.fotoUrl}', '_blank')">📷 Ver Assinatura</button>` : `<div class="upload-wrapper"><button class="btn-upload">📸 Anexar Foto do Protocolo</button><input type="file" accept="image/*" capture="environment" onchange="uploadFoto('${docId}', this.files[0])"></div><div id="progresso-${docId}" style="font-size:12px;color:var(--info-color);margin-top:5px;font-weight:bold;"></div>`}
                ${pasta.fotoEvidenciaUrl ? `<button class="btn-ver-foto" onclick="window.open('${pasta.fotoEvidenciaUrl}', '_blank')" style="background: var(--primary-color); margin-top: 5px;">📷 Ver Evidência do Aluno</button>` : `<div class="upload-wrapper" style="margin-top: 5px;"><button class="btn-upload" style="background: var(--primary-color);">📸 Anexar Atividade/Evidência</button><input type="file" accept="image/*" capture="environment" onchange="uploadFotoEvidencia('${docId}', this.files[0])"></div><div id="progresso-evidencia-${docId}" style="font-size:12px;color:var(--primary-color);margin-top:5px;font-weight:bold;"></div>`}`;
                listaDiv.appendChild(card);
            });
            
            // Atualiza Dashboard na Tela
            document.getElementById('stat-total').innerText = contTotal;
            document.getElementById('stat-assinado').innerText = contAssinado;
            document.getElementById('stat-pendente').innerText = contPendente;

            if (contDivergentes > 0) {
                showToast(`🧹 ${contDivergentes} registos corrompidos (>10 aulas) foram deletados automaticamente.`, "info");
            }

            if (listaDiv.innerHTML === '') {
                listaDiv.innerHTML = '<p>Nenhum registo ativo encontrado. Os registos antigos podem ter sido excluídos automaticamente.</p>';
            }

        } catch(e) { console.warn(e); listaDiv.innerHTML = '<p>Erro ao carregar o histórico.</p>'; }
    };

    window.excluirPasta = async function(docId) { if(confirm("⚠️ Eliminar permanentemente este registo?")) { try { await deleteDoc(doc(db, "pastas_protocolos", docId)); showToast("Registo eliminado!", "success"); window.carregarPastas(); } catch(e) { showToast("Erro ao eliminar.", "error"); } } }

    window.editarPasta = function(docId) {
        const p = window.dadosPastasMemoria[docId]; if(!p) return;
        ['professor','componente','turma','qtdAlunos','qtdAulas','qtdAulasSemana','campo','habilidade','objeto','tematica','desenvolvimento','retorno'].forEach(id => { if(document.getElementById(id)) document.getElementById(id).value = p[id] || ''; });
        
        if(document.getElementById('tipoAssinatura')) document.getElementById('tipoAssinatura').value = p.tipoAssinatura || 'manual';

        let dIni = p.dataInicioOrig;
        if (!dIni && p.datas && p.datas.length > 0) dIni = p.datas[0].split('/').reverse().join('-');
        if (dIni) document.getElementById('dataInicio').value = dIni;

        let dFim = p.dataFimOrig;
        if (!dFim && p.datas && p.datas.length > 0) dFim = p.datas[p.datas.length - 1].split('/').reverse().join('-');
        if (dFim) document.getElementById('dataFim').value = dFim;

        if(p.envios) { 
            document.getElementById('envioVideoaula').checked = p.envios.video || false; 
            document.getElementById('envioImpressa').checked = p.envios.impressa || false; 
            document.getElementById('envioWhatsapp').checked = p.envios.wpp || false; 
            document.getElementById('envioOutro').value = p.envios.outro || ''; 
        } else {
            document.getElementById('envioVideoaula').checked = false; 
            document.getElementById('envioImpressa').checked = false; 
            document.getElementById('envioWhatsapp').checked = false; 
            document.getElementById('envioOutro').value = '';
        }

        salvarRascunhoLocal(); 
        
        // QoL: Reprocessa o tamanho das caixas de texto ao editar
        document.querySelectorAll('textarea').forEach(el => {
            el.style.height = 'auto';
            el.style.height = (el.scrollHeight) + 'px';
        });

        // Limpa possíveis alertas de erro
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));

        window.editandoDocId = docId; 
        document.getElementById('aviso-edicao').style.display = 'flex'; 
        document.getElementById('btnGerarTudo').innerHTML = '🔄 Atualizar Registo no Histórico'; 
        document.querySelector('.tabs-nav button').click(); 
        window.scrollTo(0,0);
    }

    window.cancelarEdicao = function() { 
        window.editandoDocId = null; 
        document.getElementById('aviso-edicao').style.display = 'none'; 
        document.getElementById('btnGerarTudo').innerHTML = '🚀 Gerar e Salvar Documentos'; 
        
        document.getElementById('aulaForm').reset();
        localStorage.removeItem('rascunho_aula');
        
        // Limpa erros ao cancelar
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));

        // Reseta tamanho das textareas
        document.querySelectorAll('textarea').forEach(el => {
            el.style.height = '80px';
        });
        
        showToast("Formulário limpo com sucesso.", "info"); 
    }

    window.uploadFoto = async function(docId, file) {
        if(!navigator.onLine) { showToast("Precisa de internet para enviar fotos.", "warning"); return; }
        if(!file) return; const pt = document.getElementById(`progresso-${docId}`); pt.innerText = "A Enviar...";
        try {
            const uploadTask = uploadBytesResumable(ref(storage, `protocolos_assinados/${auth.currentUser.uid}/${docId}_${file.name}`), file);
            uploadTask.on('state_changed', (snap) => { pt.innerText = `A enviar... ${Math.round((snap.bytesTransferred / snap.totalBytes) * 100)}%`; }, (err) => { showToast("Falha no anexo", "error"); }, async () => { await updateDoc(doc(db, "pastas_protocolos", docId), { fotoUrl: await getDownloadURL(uploadTask.snapshot.ref) }); showToast("Anexado com sucesso!"); window.carregarPastas(); });
        } catch (e) {}
    };

    window.uploadFotoEvidencia = async function(docId, file) {
        if(!navigator.onLine) { showToast("Precisa de internet para enviar fotos.", "warning"); return; }
        if(!file) return; const pt = document.getElementById(`progresso-evidencia-${docId}`); pt.innerText = "A Enviar...";
        try {
            const uploadTask = uploadBytesResumable(ref(storage, `evidencias_alunos/${auth.currentUser.uid}/${docId}_${file.name}`), file);
            uploadTask.on('state_changed', 
                (snap) => { pt.innerText = `A enviar... ${Math.round((snap.bytesTransferred / snap.totalBytes) * 100)}%`; }, 
                (err) => { showToast("Falha no anexo da evidência", "error"); }, 
                async () => { 
                    await updateDoc(doc(db, "pastas_protocolos", docId), { fotoEvidenciaUrl: await getDownloadURL(uploadTask.snapshot.ref) }); 
                    showToast("Evidência anexada com sucesso!"); 
                    window.carregarPastas(); 
                }
            );
        } catch (e) {
            showToast("Erro ao processar arquivo.", "error");
        }
    };
