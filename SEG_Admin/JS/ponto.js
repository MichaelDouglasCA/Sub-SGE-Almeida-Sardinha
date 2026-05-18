
    // ==========================================
    // SISTEMA DE TEMAS E NOTIFICAÇÕES (UI)
    // ==========================================
    function toggleTheme() {
        const body = document.body;
        const btn = document.getElementById('btnTheme');
        body.classList.toggle('dark-mode');
        
        if (body.classList.contains('dark-mode')) {
            localStorage.setItem('pontoTema', 'dark');
            btn.innerHTML = '☀️ Claro';
        } else {
            localStorage.setItem('pontoTema', 'light');
            btn.innerHTML = '🌙 Escuro';
        }
    }

    if (localStorage.getItem('pontoTema') === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('btnTheme').innerHTML = '☀️ Claro';
    }

    function showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = '✅';
        if (type === 'error') icon = '❌';
        if (type === 'info') icon = 'ℹ️';

        toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => { toast.remove(); }, 3000);
    }

    // ==========================================
    // INICIALIZAÇÃO DE DATAS ATUAIS (MÊS/ANO)
    // ==========================================
    const dataAtual = new Date();
    const anoAtual = dataAtual.getFullYear();
    const mesAtualNumero = String(dataAtual.getMonth() + 1).padStart(2, '0');
    
    // Seta o Mês/Ano inicial de geração de folha
    document.getElementById('mesAno').value = `${anoAtual}-${mesAtualNumero}`;

    // Variável para a visão do calendário, inicia no mês e ano atual real
    let dataAtualVisao = new Date(anoAtual, dataAtual.getMonth(), 1);


    // ==========================================
    // CONFIGURAÇÃO FIREBASE
    // ==========================================
    const firebaseConfig = {
        apiKey: "AIzaSyDsZ19-3h_2vgkGXs0qxPYkslwd93sq-S0",
        authDomain: "pibid-d8d73.firebaseapp.com",
        projectId: "pibid-d8d73",
        storageBucket: "pibid-d8d73.firebasestorage.app",
        messagingSenderId: "1061664782089",
        appId: "1:1061664782089:web:af3ecfd0004315cb2245d8"
    };

    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    let servidoresLocal = [];
    let calendarioLocal = [];

    // ==========================================
    // SINCRONIZAÇÃO EM TEMPO REAL
    // ==========================================
    const cloudStatus = document.getElementById('cloudStatus');

    db.collection("servidores").onSnapshot((snapshot) => {
        servidoresLocal = [];
        snapshot.forEach((doc) => { servidoresLocal.push({ id: doc.id, ...doc.data() }); });
        cloudStatus.innerHTML = '<span style="font-size: 1.2em;">☁️</span> Online';
        cloudStatus.style.background = 'var(--success-color)';
        renderizarTabelaServidores(); atualizarSelectServidores();
    }, (error) => {
        console.error("Erro Firebase:", error);
        cloudStatus.innerHTML = '❌ Sem Internet / Permissão'; 
        cloudStatus.style.background = "var(--danger-color)";
        showToast("Conexão com a nuvem perdida.", "error");
    });

    db.collection("calendario").onSnapshot((snapshot) => {
        calendarioLocal = [];
        snapshot.forEach((doc) => { calendarioLocal.push(doc.data()); });
        renderizarCalendarioVisual();
    });

    // ==========================================
    // IMPORTAÇÃO AUTOMÁTICA SEDUC-TO 2026
    // ==========================================
    async function importarCalendarioTO2026() {
        if (!confirm("Isso importará automaticamente todos os Feriados, Sábados Letivos e Datas Comemorativas (Informativas) de 2026 para a nuvem. Deseja continuar?")) return;

        const dados2026 = [
            { data: '2026-01-01', descricao: 'CONFRATERNIZAÇÃO UNIVERSAL', tipo: 'BLOQUEIO' },
            { data: '2026-02-17', descricao: 'CARNAVAL', tipo: 'BLOQUEIO' },
            { data: '2026-03-18', descricao: 'AUTONOMIA DO TOCANTINS', tipo: 'BLOQUEIO' },
            { data: '2026-04-03', descricao: 'PAIXÃO DE CRISTO', tipo: 'BLOQUEIO' },
            { data: '2026-04-21', descricao: 'TIRADENTES', tipo: 'BLOQUEIO' },
            { data: '2026-05-01', descricao: 'DIA DO TRABALHO', tipo: 'BLOQUEIO' },
            { data: '2026-06-04', descricao: 'CORPUS CHRISTI', tipo: 'BLOQUEIO' },
            { data: '2026-09-07', descricao: 'INDEPENDÊNCIA DO BRASIL', tipo: 'BLOQUEIO' },
            { data: '2026-10-12', descricao: 'NOSSA SRA. APARECIDA / DIA DAS CRIANÇAS', tipo: 'BLOQUEIO' },
            { data: '2026-10-15', descricao: 'DIA DO PROFESSOR', tipo: 'BLOQUEIO' },
            { data: '2026-11-02', descricao: 'FINADOS', tipo: 'BLOQUEIO' },
            { data: '2026-11-15', descricao: 'PROCLAMAÇÃO DA REPÚBLICA', tipo: 'BLOQUEIO' },
            { data: '2026-11-20', descricao: 'CONSCIÊNCIA NEGRA', tipo: 'BLOQUEIO' },
            { data: '2026-12-25', descricao: 'NATAL', tipo: 'BLOQUEIO' },
            { data: '2026-07-01', descricao: 'RECUPERAÇÃO SEMESTRAL (EJA)', tipo: 'BLOQUEIO' },
            { data: '2026-07-02', descricao: 'RECUPERAÇÃO SEMESTRAL (EJA)', tipo: 'BLOQUEIO' },
            { data: '2026-07-03', descricao: 'RECUPERAÇÃO SEMESTRAL (EJA)', tipo: 'BLOQUEIO' },
            { data: '2026-12-19', descricao: 'RECUPERAÇÃO FINAL', tipo: 'BLOQUEIO' },
            { data: '2026-12-21', descricao: 'RECUPERAÇÃO FINAL', tipo: 'BLOQUEIO' },
            { data: '2026-12-22', descricao: 'RECUPERAÇÃO FINAL', tipo: 'BLOQUEIO' },
            { data: '2026-02-07', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-04-11', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-05-09', descricao: 'SÁBADO LETIVO / DIA DA FAMÍLIA', tipo: 'SABADO_LETIVO' },
            { data: '2026-08-08', descricao: 'SÁBADO LETIVO / DIA DA FAMÍLIA', tipo: 'SABADO_LETIVO' },
            { data: '2026-08-29', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-09-19', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-11-14', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-11-28', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-12-05', descricao: 'SÁBADO LETIVO', tipo: 'SABADO_LETIVO' },
            { data: '2026-02-22', descricao: 'DIA DO HIGIENIZADOR ESCOLAR', tipo: 'INFORMATIVO' },
            { data: '2026-02-27', descricao: 'DIA DO LIVRO DIDÁTICO', tipo: 'INFORMATIVO' },
            { data: '2026-04-19', descricao: 'POVOS INDÍGENAS', tipo: 'INFORMATIVO' },
            { data: '2026-05-15', descricao: 'ASSISTENTE SOCIAL', tipo: 'INFORMATIVO' },
            { data: '2026-05-27', descricao: 'INÍCIO CENSO ESCOLAR', tipo: 'INFORMATIVO' },
            { data: '2026-06-20', descricao: 'DIA DO VIGIA', tipo: 'INFORMATIVO' },
            { data: '2026-08-22', descricao: 'COORDENADOR PEDAGÓGICO', tipo: 'INFORMATIVO' },
            { data: '2026-08-27', descricao: 'DIA DO PSICÓLOGO', tipo: 'INFORMATIVO' },
            { data: '2026-09-09', descricao: 'COORDENADOR FINANCEIRO', tipo: 'INFORMATIVO' },
            { data: '2026-09-23', descricao: 'EDUCAÇÃO PROFISSIONAL', tipo: 'INFORMATIVO' },
            { data: '2026-09-30', descricao: 'SECRETÁRIO(A) ESCOLAR', tipo: 'INFORMATIVO' },
            { data: '2026-10-19', descricao: 'MONITORAMENTO PATRIMONIAL', tipo: 'INFORMATIVO' },
            { data: '2026-10-30', descricao: 'MANIPULADOR DE ALIMENTOS', tipo: 'INFORMATIVO' },
            { data: '2026-11-12', descricao: 'DIA DO DIRETOR ESCOLAR', tipo: 'INFORMATIVO' },
            { data: '2026-12-04', descricao: 'ORIENTADOR EDUCACIONAL', tipo: 'INFORMATIVO' }
        ];

        cloudStatus.innerHTML = '☁️ Injetando dados...';
        try {
            const batch = db.batch();
            dados2026.forEach(evento => {
                const ref = db.collection("calendario").doc(evento.data);
                batch.set(ref, evento);
            });
            await batch.commit();
            showToast("Calendário de 2026 inserido com sucesso!", "success");
        } catch(e) {
            showToast("Erro ao importar o calendário.", "error");
        }
    }


    // ==========================================
    // BACKUP E RESTAURAÇÃO FIREBASE
    // ==========================================
    function exportarBackup() {
        const data = { servidores: servidoresLocal, calendario: calendarioLocal };
        const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url;
        a.download = `Backup_Ponto_Sardinha_${new Date().toISOString().split('T')[0]}.json`;
        a.click(); URL.revokeObjectURL(url);
        showToast("Backup baixado com sucesso!", "success");
    }

    async function importarBackup(event) {
        const file = event.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                cloudStatus.innerHTML = '☁️ Sincronizando...';
                const data = JSON.parse(e.target.result);
                if (data.servidores && data.calendario) {
                    const batch = db.batch();
                    data.servidores.forEach(s => {
                        const ref = db.collection("servidores").doc(s.id || db.collection("servidores").doc().id);
                        const { id, ...servidorDados } = s; 
                        batch.set(ref, servidorDados);
                    });
                    data.calendario.forEach(c => {
                        const ref = db.collection("calendario").doc(c.data);
                        batch.set(ref, c);
                    });
                    await batch.commit();
                    showToast("Dados restaurados na Nuvem!", "success");
                }
            } catch (err) { showToast("Arquivo inválido ou corrompido.", "error"); }
            document.getElementById('fileImport').value = '';
        };
        reader.readAsText(file);
    }

    // ==========================================
    // NAVEGAÇÃO E LÓGICA DE INTERFACE
    // ==========================================
    function mudarAba(aba) {
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(`aba-${aba}`).classList.add('active');
        event.target.classList.add('active');
        if(aba === 'calendario') renderizarCalendarioVisual();
    }

    const nomesMeses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    function mudarMesCalendario(direcao) {
        dataAtualVisao.setMonth(dataAtualVisao.getMonth() + direcao);
        renderizarCalendarioVisual(); resetarFormularioCalendario();
    }

    function renderizarCalendarioVisual() {
        const ano = dataAtualVisao.getFullYear(); const mes = dataAtualVisao.getMonth();
        document.getElementById('mesAnoAtual').innerText = `${nomesMeses[mes]} ${ano}`;
        const grid = document.getElementById('gridDias'); grid.innerHTML = '';
        const primeiroDiaSemana = new Date(ano, mes, 1).getDay(); const diasNoMes = new Date(ano, mes + 1, 0).getDate();
        
        for (let i = 0; i < primeiroDiaSemana; i++) { grid.innerHTML += '<div class="calendar-day empty"></div>'; }
        
        for (let dia = 1; dia <= diasNoMes; dia++) {
            const dataCompleta = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
            const diaDaSemana = new Date(ano, mes, dia).getDay();
            const divDia = document.createElement('div'); divDia.className = 'calendar-day';
            if(diaDaSemana === 0 || diaDaSemana === 6) divDia.classList.add('bg-weekend');
            
            const evento = calendarioLocal.find(e => e.data === dataCompleta);
            let htmlInner = `<div class="day-number">${dia}</div>`;
            if (evento) {
                let colorClass = evento.tipo === 'BLOQUEIO' ? 'event-bloqueio' : (evento.tipo === 'SABADO_LETIVO' ? 'event-sabado-letivo' : 'event-informativo');
                htmlInner += `<div class="day-event ${colorClass}">${evento.descricao}</div>`;
            }
            
            divDia.innerHTML = htmlInner;
            divDia.onclick = () => selecionarDiaCalendario(dataCompleta, dia, mes, ano, evento, divDia);
            grid.appendChild(divDia);
        }
    }

    function selecionarDiaCalendario(dataISO, dia, mes, ano, evento, elDOM) {
        document.querySelectorAll('.calendar-day').forEach(el => el.classList.remove('selected'));
        elDOM.classList.add('selected');
        document.getElementById('lblDiaSelecionado').innerText = `${String(dia).padStart(2,'0')}/${String(mes+1).padStart(2,'0')}/${ano}`;
        document.getElementById('calData').value = dataISO; document.getElementById('btnSalvarEvento').disabled = false;
        if (evento) {
            document.getElementById('calDescricao').value = evento.descricao; document.getElementById('calTipo').value = evento.tipo; document.getElementById('btnExcluirEvento').style.display = 'block';
        } else {
            document.getElementById('calDescricao').value = ''; document.getElementById('calTipo').value = 'BLOQUEIO'; document.getElementById('btnExcluirEvento').style.display = 'none';
        }
    }

    function resetarFormularioCalendario() {
        document.getElementById('lblDiaSelecionado').innerText = 'Nenhuma data selecionada'; document.getElementById('calData').value = ''; document.getElementById('calDescricao').value = '';
        document.getElementById('btnSalvarEvento').disabled = true; document.getElementById('btnExcluirEvento').style.display = 'none';
    }

    async function salvarEventoCalendario() {
        const data = document.getElementById('calData').value; 
        const descricao = document.getElementById('calDescricao').value.toUpperCase(); 
        const tipo = document.getElementById('calTipo').value;
        if(!data || !descricao) {
            showToast("Preencha a descrição do evento.", "error");
            return;
        }
        await db.collection("calendario").doc(data).set({ data, descricao, tipo });
        showToast("Dia atualizado no calendário!", "success");
        resetarFormularioCalendario();
    }

    async function excluirEventoCalendarioAtual() {
        const data = document.getElementById('calData').value;
        if(!data) return;
        await db.collection("calendario").doc(data).delete();
        showToast("Dia limpo com sucesso.", "info");
        resetarFormularioCalendario();
    }

    // ==========================================
    // OPERAÇÕES DE SERVIDORES FIREBASE E FILTROS
    // ==========================================
    const diasSemanaNome = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];

    async function salvarServidor() {
        const id = document.getElementById('cadId').value;
        const nome = document.getElementById('cadNome').value.toUpperCase();
        
        if(!nome) { showToast("Preencha o nome do servidor.", "error"); return; }

        const servidor = {
            nome: nome,
            matricula: document.getElementById('cadMatricula').value.toUpperCase(),
            cargo: document.getElementById('cadCargo').value,
            funcao: document.getElementById('cadFuncao').value.toUpperCase(),
            tipo: document.getElementById('cadTipo').value,
            livreDocencia: document.getElementById('cadLivreDocencia').value
        };

        try {
            if (id) {
                await db.collection("servidores").doc(id).update(servidor);
                showToast("Servidor atualizado!", "success");
            } else {
                await db.collection("servidores").add(servidor);
                showToast("Servidor cadastrado!", "success");
            }
            document.getElementById('cadId').value = ''; document.getElementById('cadNome').value = ''; document.getElementById('cadMatricula').value = ''; document.getElementById('cadLivreDocencia').value = '';
            document.getElementById('cadFuncao').value = '';
        } catch (error) { showToast("Erro de permissão no Firebase.", "error"); }
    }

    async function excluirServidor(id) { 
        if(confirm("Tem certeza que deseja excluir este servidor da Nuvem? Esta ação não pode ser desfeita.")) {
            await db.collection("servidores").doc(id).delete(); 
            showToast("Servidor excluído.", "info");
        }
    }

    function editarServidor(id) {
        const s = servidoresLocal.find(item => item.id === id); if(!s) return;
        document.getElementById('cadId').value = s.id; document.getElementById('cadNome').value = s.nome; document.getElementById('cadMatricula').value = s.matricula; document.getElementById('cadCargo').value = s.cargo; document.getElementById('cadFuncao').value = s.funcao; document.getElementById('cadTipo').value = s.tipo; document.getElementById('cadLivreDocencia').value = s.livreDocencia || '';
        window.scrollTo({top: 0, behavior: 'smooth'});
        showToast("Editando: " + s.nome, "info");
    }

    // LISTAR SERVIDORES COM FILTRO ALFABÉTICO, CARGO E BUSCA DE NOME
    function renderizarTabelaServidores() {
        const tbody = document.getElementById('tabelaListaServidores'); tbody.innerHTML = '';
        const filtro = document.getElementById('filtroListaTabela').value;
        const termoBusca = document.getElementById('buscaNomeTabela').value.toUpperCase();

        let listaFiltrada = servidoresLocal;
        
        if (filtro !== 'todos') {
            listaFiltrada = listaFiltrada.filter(s => s.tipo === filtro || s.tipo === 'Ambos');
        }
        if (termoBusca) {
            listaFiltrada = listaFiltrada.filter(s => s.nome.includes(termoBusca));
        }

        if(listaFiltrada.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted);">Nenhum servidor encontrado para este filtro.</td></tr>';
            return;
        }

        const listaOrdenada = [...listaFiltrada].sort((a, b) => a.nome.localeCompare(b.nome));

        listaOrdenada.forEach(s => {
            const tr = document.createElement('tr'); 
            const diaLivre = s.livreDocencia ? diasSemanaNome[s.livreDocencia] : '-';
            let tipoBadge = s.tipo === 'Ambos' ? '🔄 Ambos' : (s.tipo === 'Professor' ? '🎓 Prof' : '🏢 Admin');

            tr.innerHTML = `
                <td><strong>${s.nome}</strong><br><small style="color:var(--text-muted)">${tipoBadge}</small></td>
                <td>${s.matricula}</td>
                <td>${s.cargo}<br><small style="color:var(--text-muted)">${s.funcao}</small></td>
                <td>${diaLivre}</td>
                <td class="actions">
                    <button class="btn btn-edit" onclick="editarServidor('${s.id}')">✏️</button>
                    <button class="btn btn-delete" onclick="excluirServidor('${s.id}')">🗑️</button>
                </td>`;
            tbody.appendChild(tr);
        });
    }

    function atualizarSelectServidores() {
        const select = document.getElementById('selectServidor'); 
        const termoBusca = document.getElementById('buscaSelect') ? document.getElementById('buscaSelect').value.toUpperCase() : '';
        const valorAtual = select.value; 

        select.innerHTML = '<option value="">-- Selecione para visualizar --</option>';
        
        let lista = servidoresLocal;
        if (termoBusca) {
            lista = lista.filter(s => s.nome.includes(termoBusca));
        }
        
        lista.sort((a, b) => a.nome.localeCompare(b.nome)).forEach(s => {
            if (s.tipo === 'Ambos') {
                adicionarOpcaoSelect(select, s, 'Administrativo', `🏢 ${s.nome} (Admin)`); 
                adicionarOpcaoSelect(select, s, 'Professor', `🎓 ${s.nome} (Professor)`);
            } else { 
                const icone = s.tipo === 'Professor' ? '🎓' : '🏢';
                adicionarOpcaoSelect(select, s, s.tipo, `${icone} ${s.nome}`); 
            }
        });
        
        if(valorAtual && Array.from(select.options).some(opt => opt.value === valorAtual)) {
            select.value = valorAtual;
        }
    }

    function adicionarOpcaoSelect(select, servidor, tipoForcado, textoExibicao) {
        const opt = document.createElement('option'); const servClone = { ...servidor, tipoImpresso: tipoForcado }; 
        opt.value = servidor.id + '-' + tipoForcado; opt.text = textoExibicao; opt.dataset.dados = JSON.stringify(servClone);
        select.appendChild(opt);
    }

    // ==========================================
    // GERAR FOLHA DE PONTO E IMPRESSÃO EM LOTE
    // ==========================================
    const diasSemana = ['DOMINGO', 'SEGUNDA-FEIRA', 'TERÇA-FEIRA', 'QUARTA-FEIRA', 'QUINTA-FEIRA', 'SEXTA-FEIRA', 'SÁBADO'];

    document.getElementById('selectServidor').addEventListener('change', gerarFolha);
    document.getElementById('mesAno').addEventListener('change', gerarFolha);

    function preencherFolhaBase(servidor, mesAnoStr) {
        const [ano, mes] = mesAnoStr.split('-');
        const isProf = servidor.tipoImpresso === 'Professor';
        
        const isGuarda = servidor.cargo === 'GUARDA NOTURNO';
        
        document.getElementById('tituloFolha').innerText = isProf ? "LIVRO DE PONTO DOS PROFESSORES" : "LIVRO PONTO ADMINISTRATIVO";
        document.getElementById('lblNome').innerText = servidor.nome; 
        document.getElementById('lblMatricula').innerText = servidor.matricula; 
        document.getElementById('lblCargo').innerText = servidor.cargo;
        document.getElementById('lblFuncao').innerText = isProf && !servidor.funcao.includes("PROFESSOR") ? `${servidor.funcao} / PROFº REGENTE` : servidor.funcao;
        document.getElementById('lblMesAno').innerText = `${mes}/${ano}`;

        const numDias = new Date(ano, mes, 0).getDate(); 
        const tbody = document.getElementById('tabelaPonto'); 
        tbody.innerHTML = '';
        const livreDocDia = servidor.livreDocencia ? parseInt(servidor.livreDocencia) : -1;

        for (let dia = 1; dia <= numDias; dia++) {
            const diaFormatado = String(dia).padStart(2, '0'); 
            const dataCompleta = `${ano}-${mes}-${diaFormatado}`;
            const diaSem = new Date(ano, mes - 1, dia).getDay(); 
            const nomeDia = diasSemana[diaSem];
            const evento = calendarioLocal.find(e => e.data === dataCompleta); 
            const tr = document.createElement('tr');
            
            if (isGuarda) {
                // Guarda Noturno tem sempre livre (mesmo feriados) para poder assinar os plantões
                tr.innerHTML = `<td>${diaFormatado}</td><td></td><td></td><td></td><td></td><td></td><td></td>`;
            } else if (evento && evento.tipo === 'BLOQUEIO') {
                // Feriados/Recessos (Bloqueios totais)
                tr.innerHTML = `<td class="holiday">${diaFormatado}</td><td class="holiday" colspan="2">${evento.descricao}</td><td class="holiday">RECESSO / FERIADO</td><td class="holiday" colspan="3">${evento.descricao}</td>`;
            } else if (evento && evento.tipo === 'SABADO_LETIVO') {
                // Sábado Letivo (Linha liberada, mas com fundo verde)
                tr.innerHTML = `<td class="sabado-letivo-bg">${diaFormatado}</td><td class="sabado-letivo-bg"></td><td class="sabado-letivo-bg"></td><td class="sabado-letivo-bg"></td><td class="sabado-letivo-bg"></td><td class="sabado-letivo-bg"></td><td class="sabado-letivo-bg"></td>`;
            } else if (diaSem === 0 || diaSem === 6) {
                // Sábados e Domingos sem aula
                tr.innerHTML = `<td class="weekend">${diaFormatado}</td><td class="weekend" colspan="2">${nomeDia}</td><td class="weekend"></td><td class="weekend" colspan="2">${nomeDia}</td><td class="weekend"></td>`;
            } else if (isProf && diaSem === livreDocDia) {
                // Dia de Livre Docência dos professores
                tr.innerHTML = `<td class="livre-docencia">${diaFormatado}</td><td class="livre-docencia" colspan="2">LIVRE DOCÊNCIA</td><td class="livre-docencia"></td><td class="livre-docencia" colspan="2">LIVRE DOCÊNCIA</td><td class="livre-docencia"></td>`;
            } else {
                // Dias úteis comuns ou "INFORMATIVOS"
                // O informativo apenas indica uma data no calendário visual, mas para assinar o ponto, é dia normal.
                tr.innerHTML = `<td>${diaFormatado}</td><td></td><td></td><td></td><td></td><td></td><td></td>`;
            }
            tbody.appendChild(tr);
        }
    }

    function gerarFolha() {
        const select = document.getElementById('selectServidor'); const folha = document.getElementById('folhaPonto');
        if (!select.value) { folha.style.display = 'none'; return; }
        
        const servidor = JSON.parse(select.options[select.selectedIndex].dataset.dados);
        const mesAnoStr = document.getElementById('mesAno').value;
        
        preencherFolhaBase(servidor, mesAnoStr);
        folha.style.display = 'block';
    }

    function imprimirTodasFolhas(filtro) {
        const mesAnoStr = document.getElementById('mesAno').value;
        if (!mesAnoStr) { showToast("Selecione o mês/ano primeiro.", "error"); return; }
        if (servidoresLocal.length === 0) { showToast("Nenhum servidor na nuvem.", "error"); return; }

        let container = document.getElementById('batchPrintContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'batchPrintContainer';
            container.style.display = 'none'; 
            document.querySelector('.container').appendChild(container);
        }
        container.innerHTML = ''; 

        let listaImpressao = [];
        servidoresLocal.sort((a, b) => a.nome.localeCompare(b.nome)).forEach(s => {
            if (s.tipo === 'Ambos') {
                if (filtro === 'todos' || filtro === 'admin') listaImpressao.push({ ...s, tipoImpresso: 'Administrativo' });
                if (filtro === 'todos' || filtro === 'prof') listaImpressao.push({ ...s, tipoImpresso: 'Professor' });
            } else if (s.tipo === 'Professor' && (filtro === 'todos' || filtro === 'prof')) {
                listaImpressao.push({ ...s, tipoImpresso: 'Professor' });
            } else if (s.tipo === 'Administrativo' && (filtro === 'todos' || filtro === 'admin')) {
                listaImpressao.push({ ...s, tipoImpresso: 'Administrativo' });
            }
        });

        if(listaImpressao.length === 0) {
            showToast("Nenhum servidor encontrado para este filtro.", "info");
            return;
        }

        const select = document.getElementById('selectServidor');
        const selectOriginal = select.value;
        const folhaTemplate = document.getElementById('folhaPonto');

        listaImpressao.forEach(servidor => {
            preencherFolhaBase(servidor, mesAnoStr);
            
            let clone = folhaTemplate.cloneNode(true);
            clone.id = ""; 
            clone.style.display = 'block';
            clone.classList.add('folha-page'); 
            
            const btnPrint = clone.querySelector('.btn-print');
            if (btnPrint) btnPrint.remove();

            container.appendChild(clone);
        });

        if (selectOriginal) {
            select.value = selectOriginal;
            gerarFolha(); 
        } else {
            folhaTemplate.style.display = 'none';
        }

        document.body.classList.add('batch-printing');
        
        const oldTitle = document.title;
        const [ano, mes] = mesAnoStr.split('-');
        let sufixo = filtro === 'todos' ? 'Geral' : (filtro === 'prof' ? 'Professores' : 'Administrativo');
        document.title = `Folhas_Lote_${sufixo}_${mes}_${ano}`;
        
        showToast(`Gerando PDF de ${listaImpressao.length} folhas...`, "success");
        
        setTimeout(() => {
            window.print();
            
            document.body.classList.remove('batch-printing');
            container.innerHTML = '';
            document.title = oldTitle; 
        }, 500); 
    }
