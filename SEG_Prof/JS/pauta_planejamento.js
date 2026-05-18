
          import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";


    import { 
        textoReferenciasPadrao, 
        feriadosFixos, 
        sabadosLetivos, 
        materiasTecnicas, 
        disciplinasPorTurma, 
        gradePorTurma 
    } from '../../Banco_Dados/dadosGlobais.js';



        firebase.initializeApp(firebaseConfig);
        const auth = firebase.auth();
        const db = firebase.firestore();
        let pautasGlobais = []; 

        // ==========================================
        // SISTEMA DE RASCUNHO LOCAL (Auto-Save)
        // ==========================================
        function salvarRascunhoLocal() {
            if(!hasUnsavedChanges) return; // Só salva se houver digitação
            const rascunho = {
                area: document.getElementById('in_area').value,
                bimestre: document.getElementById('in_bimestre').value,
                data: document.getElementById('in_data').value,
                atividades: document.getElementById('in_atividades').value,
                rodape: document.getElementById('in_rodape').value,
                habilidades: Array.from(document.querySelectorAll('#tab_hab_form tbody tr')).map(tr => ({ t: tr.querySelector('.h-t').value, h: tr.querySelector('.h-h').value, c: tr.querySelector('.h-c').value })),
                tabela_sge: Array.from(document.querySelectorAll('#tab_sge_form tbody tr')).map(tr => ({ d: tr.querySelector('.s-d').value, t: tr.querySelector('.s-t').value, pc: tr.querySelector('.s-pc').value, pa: tr.querySelector('.s-pa').value, ca: tr.querySelector('.s-ca').value, f: tr.querySelector('.s-f').value, n: tr.querySelector('.s-n').value, p: tr.querySelector('.s-p').value })),
                notificacoes: Array.from(document.querySelectorAll('.notif-item')).map(div => ({ texto: div.querySelector('.in-notif-texto').value, ass: div.querySelector('.in-notif-ass').value }))
            };
            localStorage.setItem('sge_rascunho_salvo', JSON.stringify(rascunho));
        }

        // Executa o auto-save a cada 5 segundos se algo foi alterado
        setInterval(salvarRascunhoLocal, 5000);

        function verificarRascunho() {
            const salvo = localStorage.getItem('sge_rascunho_salvo');
            if(salvo) {
                document.getElementById('btn_restaurar_rascunho').style.display = 'inline-flex';
            }
        }

        function restaurarRascunho() {
            try {
                const p = JSON.parse(localStorage.getItem('sge_rascunho_salvo'));
                if(!p) return;
                
                ['area','bimestre','data','atividades','rodape'].forEach(k => document.getElementById(`in_${k}`).value = p[k] || '');
                
                document.querySelector('#tab_hab_form tbody').innerHTML = ''; (p.habilidades || []).forEach(h => addHabilidade(h.t, h.h, h.c, false));
                document.querySelector('#tab_sge_form tbody').innerHTML = ''; (p.tabela_sge || []).forEach(s => addSGE(s.d, s.t, s.pc, s.pa, s.ca, s.f, s.n, s.p, false));
                document.getElementById('container-notificacoes').innerHTML = ''; (p.notificacoes || []).forEach(n => addNotificacao(n.texto, n.ass));
                
                document.getElementById('btn_restaurar_rascunho').style.display = 'none';
                marcarAlterado();
                showToast("Rascunho local recuperado com sucesso!");
            } catch(e) {
                showToastError("Erro ao recuperar rascunho.");
            }
        }

        function limparRascunhoLocal() {
            localStorage.removeItem('sge_rascunho_salvo');
            document.getElementById('btn_restaurar_rascunho').style.display = 'none';
        }

        // ==========================================
        // MOTOR INTELIGENTE DE AUTOPREENCHIMENTO
        // ==========================================
        const textTemplates = {
            atividades: {
                padrao: "- Verificação contínua dos registros lançados no SGE.\n- Acompanhamento do fechamento de faltas mensais.\n- Verificação de consistência entre Planos de Curso e de Aula.",
                recomposicao: "- Reunião de alinhamento com base nos descritores do SAETO/CAED.\n- Foco na criação de estratégias e trilhas de aprendizagem focadas nos déficits apontados.\n- Monitoramento dos simulados aplicados nas turmas críticas.",
                busca: "- Identificação nominal de alunos com alto índice de infrequência no SGE.\n- Planejamento de ações de resgate (contato telefônico, cartas, visitas).\n- Registro formal na plataforma da Busca Ativa Escolar.",
                conselho: "- Levantamento de dados quantitativos e qualitativos de rendimento.\n- Preenchimento da ata prévia de resultados por componente.\n- Identificação de alunos para recuperação paralela."
            },
            rodape: {
                colecoes: "Estratégias construídas com apoio das Coleções Didáticas aprovadas pelo PNLD vigente e alinhadas ao Documento Curricular do Tocantins (DCT).",
                reuniao: "Observação importante: Os dados desta pauta embasarão a Reunião de Pais e Mestres agendada para encerramento do fechamento bimestral.",
                tecnologia: "Laboratório de informática e recursos digitais (Chromebooks) disponíveis mediante agendamento prévio na coordenação.",
                feriado: "Pauta adaptada em virtude de recesso/feriado no calendário escolar do período vigente."
            },
            notificacao: {
                atraso: "Prezado(a) Professor(a), identificamos atrasos no preenchimento do Sistema de Gestão Escolar (SGE). Solicitamos a atualização urgente de frequência, conteúdo ministrado e avaliações para cumprimento dos prazos regimentais.",
                notas: "Prezado(a) Professor(a), a etapa de consolidação bimestral de notas e menções se aproxima. Pedimos atenção especial no lançamento dos instrumentos avaliativos no sistema para evitar prejuízos na emissão de boletins.",
                inconsistencia: "Prezado(a) Professor(a), notamos divergências de carga horária e/ou componentes curriculares nos seus registros do SGE. Favor procurar a coordenação para ajustes imediatos."
            }
        };

        function sugerirBimestre() {
            const mes = new Date().getMonth() + 1; 
            let sugestao = "1º BIMESTRE";
            if (mes >= 4 && mes <= 6) sugestao = "2º BIMESTRE";
            if (mes >= 8 && mes <= 9) sugestao = "3º BIMESTRE";
            if (mes >= 10) sugestao = "4º BIMESTRE";
            document.getElementById('in_bimestre').value = sugestao;
            marcarAlterado();
            showToast("Bimestre sugerido.");
        }

        function gerarTexto(tipo) {
            marcarAlterado();
            const chave = document.getElementById(`sel_${tipo}`).value;
            const campo = document.getElementById(`in_${tipo}`);
            campo.value = textTemplates[tipo][chave] || "";
            showToast("Texto preenchido.");
        }

        // ==========================================
        // UI & NOTIFICAÇÕES DINÂMICAS
        // ==========================================
        function addNotificacao(texto = '', ass = '') {
            marcarAlterado();
            const container = document.getElementById('container-notificacoes');
            const div = document.createElement('div');
            div.className = 'notif-item';
            div.innerHTML = `
                <div class="notif-header">
                    <div style="display: flex; gap: 8px;">
                        <select class="sel-notif select-sm">
                            <option value="atraso">Plano/Frequência Atrasados</option>
                            <option value="notas">Alerta de Notas Bimestrais</option>
                            <option value="inconsistencia">Inconsistência de Carga Horária</option>
                        </select>
                        <button class="btn-text-gen" onclick="gerarTextoNotifDin(this)"><i class="fa-solid fa-bolt"></i> Auto Texto</button>
                    </div>
                    <button class="btn btn-danger btn-sm" onclick="this.closest('.notif-item').remove(); marcarAlterado();"><i class="fa-solid fa-trash"></i> Remover</button>
                </div>
                <textarea class="in-notif-texto" rows="3" placeholder="Escreva a notificação aqui..." oninput="marcarAlterado()">${texto}</textarea>
                <input type="text" class="in-notif-ass" placeholder="Nome do Professor (Assinatura para o PDF)" value="${ass}" style="margin-top:15px;" oninput="marcarAlterado()">
            `;
            container.appendChild(div);
        }

        function gerarTextoNotifDin(btn) {
            marcarAlterado();
            const divNotif = btn.closest('.notif-item');
            const chave = divNotif.querySelector('.sel-notif').value;
            divNotif.querySelector('.in-notif-texto').value = textTemplates.notificacao[chave];
            showToast("Alerta injetado.");
        }

        // ==========================================
        // TABELAS COM FUNÇÃO DE CLONAGEM
        // ==========================================
        function addHabilidade(t='', h='', c='', tr=true) {
            if(tr) marcarAlterado();
            const tbody = document.querySelector('#tab_hab_form tbody');
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="text" placeholder="Ex: 1º Ano A" value="${t}" class="h-t" oninput="marcarAlterado()"></td>
                <td><input type="text" placeholder="Cód. Habilidade" value="${h}" class="h-h" oninput="marcarAlterado()"></td>
                <td><input type="text" placeholder="Componente" value="${c}" class="h-c" oninput="marcarAlterado()"></td>
                <td class="action-cell">
                    <button class="btn btn-outline btn-icon" title="Duplicar Linha" onclick="clonarLinhaHab(this)"><i class="fa-solid fa-copy"></i></button>
                    <button class="btn btn-danger btn-icon" title="Remover" onclick="this.closest('tr').remove(); marcarAlterado()"><i class="fa-solid fa-xmark"></i></button>
                </td>
            `;
            tbody.appendChild(row);
        }

        function clonarLinhaHab(btn) {
            const tr = btn.closest('tr');
            addHabilidade(tr.querySelector('.h-t').value, tr.querySelector('.h-h').value, tr.querySelector('.h-c').value);
            showToast("Linha duplicada.");
        }

        function addSGE(d='', t='', pc='', pa='', ca='', f='', n='', p='', tr=true) {
            if(tr) marcarAlterado();
            const tbody = document.querySelector('#tab_sge_form tbody');
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="text" placeholder="Nome Prof." value="${d}" class="s-d" oninput="marcarAlterado()"></td>
                <td><input type="text" placeholder="Turma/Comp." value="${t}" class="s-t" oninput="marcarAlterado()"></td>
                <td><input type="text" value="${pc}" class="s-pc" style="text-align:center" oninput="marcarAlterado()" placeholder="OK"></td>
                <td><input type="text" value="${pa}" class="s-pa" style="text-align:center" oninput="marcarAlterado()" placeholder="OK"></td>
                <td><input type="text" value="${ca}" class="s-ca" style="text-align:center" oninput="marcarAlterado()" placeholder="OK"></td>
                <td><input type="text" value="${f}" class="s-f" style="text-align:center" oninput="marcarAlterado()" placeholder="OK"></td>
                <td><input type="text" value="${n}" class="s-n" style="text-align:center" oninput="marcarAlterado()" placeholder="OK"></td>
                <td><input type="text" value="${p}" class="s-p" oninput="marcarAlterado()" placeholder="Prazo"></td>
                <td class="action-cell">
                    <button class="btn btn-outline btn-icon" title="Duplicar Linha" onclick="clonarLinhaSGE(this)"><i class="fa-solid fa-copy"></i></button>
                    <button class="btn btn-danger btn-icon" title="Remover" onclick="this.closest('tr').remove(); marcarAlterado()"><i class="fa-solid fa-xmark"></i></button>
                </td>
            `;
            tbody.appendChild(row);
        }

        function clonarLinhaSGE(btn) {
            const tr = btn.closest('tr');
            addSGE(tr.querySelector('.s-d').value, tr.querySelector('.s-t').value, tr.querySelector('.s-pc').value, tr.querySelector('.s-pa').value, tr.querySelector('.s-ca').value, tr.querySelector('.s-f').value, tr.querySelector('.s-n').value, tr.querySelector('.s-p').value);
            showToast("Linha duplicada.");
        }

        function limparTabela(tipo) {
            if(!confirm("Tem certeza que deseja apagar todas as linhas desta tabela?")) return;
            document.querySelector(`#tab_${tipo}_form tbody`).innerHTML = '';
            tipo === 'hab' ? addHabilidade() : addSGE();
            marcarAlterado();
        }

        // ==========================================
        // EXPORTAÇÃO E GERAÇÃO PDF
        // ==========================================
        function abrirPreview() {
            document.getElementById('out_escola').innerText = document.getElementById('in_escola').value;
            document.getElementById('out_endereco').innerText = document.getElementById('in_endereco').value;
            
            let dtRaw = document.getElementById('in_data').value; 
            let dataF = dtRaw ? dtRaw.split('-').reverse().join('/') : '(Sem data definida)';
            let area = document.getElementById('in_area').value.toUpperCase() || 'GERAL'; 
            let bim = document.getElementById('in_bimestre').value.toUpperCase();
            
            document.getElementById('out_titulo').innerText = `PLANEJAMENTO DE ${area} - ${bim} (${dataF})`;
            document.getElementById('out_sge_bimestre').innerText = bim;
            
            let ativLista = document.getElementById('in_atividades').value.split('\n')
                .filter(l => l.trim() !== '') 
                .map(l => `<li>${l.replace(/^- /, '')}</li>`).join(''); 
            document.getElementById('out_atividades').innerHTML = ativLista || '<li>Nenhuma atividade registrada.</li>';

            let hOut = ''; 
            document.querySelectorAll('#tab_hab_form tbody tr').forEach(tr => { 
                let t = tr.querySelector('.h-t').value; let h = tr.querySelector('.h-h').value; let c = tr.querySelector('.h-c').value;
                if(t || h || c) hOut += `<tr><td>${t}</td><td>${h}</td><td>${c}</td></tr>`; 
            }); 
            document.getElementById('out_tab_hab').innerHTML = hOut;
            document.getElementById('bloco_habilidades').style.display = hOut ? 'block' : 'none';

            let sOut = ''; 
            document.querySelectorAll('#tab_sge_form tbody tr').forEach(tr => { 
                let d = tr.querySelector('.s-d').value; let t = tr.querySelector('.s-t').value;
                if(d || t) { 
                    sOut += `<tr><td>${d}</td><td>${t}</td><td style="text-align:center">${tr.querySelector('.s-pc').value}</td><td style="text-align:center">${tr.querySelector('.s-pa').value}</td><td style="text-align:center">${tr.querySelector('.s-ca').value}</td><td style="text-align:center">${tr.querySelector('.s-f').value}</td><td style="text-align:center">${tr.querySelector('.s-n').value}</td><td>${tr.querySelector('.s-p').value}</td></tr>`;
                }
            }); 
            document.getElementById('out_tab_sge').innerHTML = sOut;
            document.getElementById('bloco_sge').style.display = sOut ? 'block' : 'none';

            let htmlNotifs = '';
            document.querySelectorAll('.notif-item').forEach(item => {
                let texto = item.querySelector('.in-notif-texto').value; 
                let ass = item.querySelector('.in-notif-ass').value;
                if(texto.trim()) {
                    htmlNotifs += `<div class="doc-notification">
                        <p style="margin:0 0 10px 0;"><strong>Alerta Individualizado:</strong> ${texto}</p>
                        <div style="margin-top: 40px; text-align: center;">
                            <span style="border-top: 1px solid #000; width: 280px; display: inline-block; padding-top: 5px; font-weight:bold; font-size:9.5pt;">${ass || 'Assinatura do(a) Professor(a)'}</span>
                        </div>
                    </div>`;
                }
            });
            document.getElementById('out_notificacoes_container').innerHTML = htmlNotifs;
            document.getElementById('out_rodape').innerText = document.getElementById('in_rodape').value;
            
            document.getElementById('modalPreview').style.display = 'flex';
        }

        function fecharPreview() { document.getElementById('modalPreview').style.display = 'none'; }
        
        function gerarPDF() {
            const areaFormatada = document.getElementById('in_area').value.replace(/\s+/g, '_') || 'Geral';
            const dataFormatada = document.getElementById('in_data').value || 'SemData';
            const options = {
                margin: [15, 15, 15, 15], 
                filename: `Pauta_${areaFormatada}_${dataFormatada}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true, letterRendering: true }, 
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
            };
            
            html2pdf().set(options).from(document.getElementById('documento-preview')).save().then(() => {
                showToast("PDF baixado com sucesso!");
                fecharPreview();
            });
        }

        // ==========================================
        // CONTROLES DE ESTADO GERAL E FIREBASE
        // ==========================================
        let hasUnsavedChanges = false;
        window.onload = () => {
            if(localStorage.getItem('sge_theme') === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
            if(!document.getElementById('pauta_id').value) novaPauta(false); 
            verificarRascunho(); // Verifica se há rascunho perdido ao carregar a tela
        };
        
        function toggleTheme() {
            const html = document.documentElement;
            if(html.getAttribute('data-theme') === 'dark') { html.removeAttribute('data-theme'); localStorage.setItem('sge_theme', 'light'); } 
            else { html.setAttribute('data-theme', 'dark'); localStorage.setItem('sge_theme', 'dark'); }
        }
        function marcarAlterado() { hasUnsavedChanges = true; document.getElementById('badge_unsaved').classList.add('show'); }
        function limparAlterado() { hasUnsavedChanges = false; document.getElementById('badge_unsaved').classList.remove('show'); limparRascunhoLocal(); }
        function showToast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<i class="fa-solid fa-circle-check" style="color:var(--success); font-size:1.4rem;"></i> <span>${msg}</span>`; document.getElementById('toastContainer').appendChild(t); setTimeout(() => t.remove(), 3000); }
        function showToastError(msg) { const t = document.createElement('div'); t.className = 'toast error'; t.innerHTML = `<span>${msg}</span>`; document.getElementById('toastContainer').appendChild(t); setTimeout(() => t.remove(), 4000); }

        function novaPauta(checkUnsaved = true) {
            if(checkUnsaved && hasUnsavedChanges && !confirm("Descartar o formulário atual e começar do zero?")) return;
            ['pauta_id','in_area','in_bimestre','in_atividades','in_rodape'].forEach(id => document.getElementById(id).value = '');
            document.getElementById('in_data').value = new Date().toISOString().split('T')[0];
            document.querySelector('#tab_hab_form tbody').innerHTML = ''; addHabilidade('', '', '', false);
            document.querySelector('#tab_sge_form tbody').innerHTML = ''; addSGE('', '', '', '', '', '', '', '', false);
            document.getElementById('container-notificacoes').innerHTML = '';
            limparAlterado();
        }

        function switchView(view) {
            document.getElementById('view-form').style.display = view === 'form' ? 'block' : 'none';
            document.getElementById('view-historico').style.display = view === 'historico' ? 'block' : 'none';
            document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
            if(view === 'form') document.querySelectorAll('.menu-item')[0].classList.add('active'); else document.querySelectorAll('.menu-item')[1].classList.add('active');
        }

        // Firebase Auth
        auth.onAuthStateChanged((user) => {
            if (user) {
                document.getElementById('btn-show-login').style.display = 'none';
                document.getElementById('user-info').style.display = 'block';
                document.getElementById('display-email').innerText = user.email;
                fecharModalAuth();
                carregarHistoricoFirebase(); 
            } else {
                document.getElementById('btn-show-login').style.display = 'flex';
                document.getElementById('user-info').style.display = 'none';
            }
        });
        function abrirModalAuth() { document.getElementById('modalAuth').style.display = 'flex'; }
        function fecharModalAuth() { document.getElementById('modalAuth').style.display = 'none'; }
        function logarFirebase() { const e = document.getElementById('auth_email').value; const s = document.getElementById('auth_senha').value; auth.signInWithEmailAndPassword(e, s).catch(()=>showToastError("Erro ao logar.")); }
        function criarContaFirebase() { const e = document.getElementById('auth_email').value; const s = document.getElementById('auth_senha').value; auth.createUserWithEmailAndPassword(e, s).catch(err=>showToastError(err.message)); }
        function sairFirebase() { auth.signOut(); }

        // Firebase DB
        function salvarPautaFirebase() {
            const user = auth.currentUser;
            if (!user) { abrirModalAuth(); return showToastError("Faça login para salvar na nuvem."); }
            
            const btnSalvar = document.querySelector('.btn-success');
            btnSalvar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
            
            const idAtual = document.getElementById('pauta_id').value || Date.now().toString();
            const pautaData = { 
                id: idAtual, area: document.getElementById('in_area').value, bimestre: document.getElementById('in_bimestre').value, 
                data: document.getElementById('in_data').value, atividades: document.getElementById('in_atividades').value, rodape: document.getElementById('in_rodape').value, 
                habilidades: Array.from(document.querySelectorAll('#tab_hab_form tbody tr')).map(tr => ({ t: tr.querySelector('.h-t').value, h: tr.querySelector('.h-h').value, c: tr.querySelector('.h-c').value })), 
                tabela_sge: Array.from(document.querySelectorAll('#tab_sge_form tbody tr')).map(tr => ({ d: tr.querySelector('.s-d').value, t: tr.querySelector('.s-t').value, pc: tr.querySelector('.s-pc').value, pa: tr.querySelector('.s-pa').value, ca: tr.querySelector('.s-ca').value, f: tr.querySelector('.s-f').value, n: tr.querySelector('.s-n').value, p: tr.querySelector('.s-p').value })), 
                notificacoes: Array.from(document.querySelectorAll('.notif-item')).map(div => ({ texto: div.querySelector('.in-notif-texto').value, ass: div.querySelector('.in-notif-ass').value })),
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            db.collection('usuarios').doc(user.uid).collection('pautas').doc(idAtual).set(pautaData).then(() => { 
                document.getElementById('pauta_id').value = idAtual; 
                limparAlterado(); 
                carregarHistoricoFirebase(); 
                showToast("Salvo na Nuvem com sucesso!"); 
                btnSalvar.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Salvar na Nuvem';
            }).catch(() => {
                showToastError("Falha ao salvar. Verifique sua conexão.");
                btnSalvar.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Salvar na Nuvem';
            });
        }

        function carregarHistoricoFirebase() {
            const user = auth.currentUser; if (!user) return;
            db.collection('usuarios').doc(user.uid).collection('pautas').get().then((querySnapshot) => {
                pautasGlobais = []; const tbody = document.getElementById('tbody-historico'); tbody.innerHTML = '';
                if (querySnapshot.empty) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">Nenhuma pauta salva na nuvem.</td></tr>'; return; }
                querySnapshot.forEach((doc) => { pautasGlobais.push(doc.data()); });
                pautasGlobais.sort((a,b) => b.timestamp - a.timestamp).forEach(p => {
                    let dData = p.data ? p.data.split('-').reverse().join('/') : '-';
                    tbody.insertAdjacentHTML('beforeend', `<tr>
                        <td>${dData}</td>
                        <td><strong>${p.area || '-'}</strong></td>
                        <td>${p.bimestre || '-'}</td>
                        <td style="text-align: right;">
                            <button class="btn btn-warning btn-sm" onclick="carregarPautaFromMemory('${p.id}', true)" title="Usar como base (Clonar)"><i class="fa-solid fa-copy"></i> Clonar</button>
                            <button class="btn btn-primary btn-sm" onclick="carregarPautaFromMemory('${p.id}', false)" title="Continuar Editando"><i class="fa-solid fa-pen"></i> Editar</button>
                            <button class="btn btn-danger btn-sm" onclick="excluirPautaFirebase('${p.id}')" title="Apagar da Nuvem"><i class="fa-solid fa-trash"></i></button>
                        </td>
                    </tr>`);
                });
            });
        }

        function excluirPautaFirebase(id) {
            const user = auth.currentUser; if (!user) return;
            if(!confirm("Apagar permanentemente este documento da Nuvem?")) return;
            db.collection('usuarios').doc(user.uid).collection('pautas').doc(id).delete()
            .then(() => {
                showToast("Documento apagado.");
                if(document.getElementById('pauta_id').value === id) novaPauta(false);
                carregarHistoricoFirebase();
            });
        }


        function carregarPautaFromMemory(id, clone = false) {
            if(!clone && hasUnsavedChanges && !confirm("Você tem dados não salvos. Deseja descartar e carregar da nuvem?")) return;
            const p = pautasGlobais.find(x => x.id === id); if(!p) return;
            
            document.getElementById('pauta_id').value = clone ? '' : p.id;
            ['area','bimestre','atividades','rodape'].forEach(k => document.getElementById(`in_${k}`).value = p[k] || '');
            document.getElementById('in_data').value = clone ? new Date().toISOString().split('T')[0] : (p.data || '');
            
            document.querySelector('#tab_hab_form tbody').innerHTML = ''; (p.habilidades || []).forEach(h => addHabilidade(h.t, h.h, h.c, false));
            document.querySelector('#tab_sge_form tbody').innerHTML = ''; (p.tabela_sge || []).forEach(s => addSGE(s.d, s.t, s.pc, s.pa, s.ca, s.f, s.n, s.p, false));
            document.getElementById('container-notificacoes').innerHTML = ''; (p.notificacoes || []).forEach(n => addNotificacao(n.texto, n.ass));
            
            if(clone) {
                marcarAlterado();
                showToast("Documento clonado! Edite os campos e salve como um novo.");
            } else {
                limparAlterado(); 
                showToast("Pauta carregada da nuvem.");
            }
            switchView('form'); 
        }
   

        // Expondo as funções para o escopo global para que o HTML consiga enxergá-las
window.switchView = switchView;
window.sairFirebase = sairFirebase;
window.abrirModalAuth = abrirModalAuth;
window.toggleTheme = toggleTheme;
window.restaurarRascunho = restaurarRascunho;
window.novaPauta = novaPauta;
window.salvarPautaFirebase = salvarPautaFirebase;
window.abrirPreview = abrirPreview;
window.sugerirBimestre = sugerirBimestre;
window.marcarAlterado = marcarAlterado;
window.gerarTexto = gerarTexto;
window.limparTabela = limparTabela;
window.addHabilidade = addHabilidade;
window.addSGE = addSGE;
window.addNotificacao = addNotificacao;
window.carregarHistoricoFirebase = carregarHistoricoFirebase;
window.fecharModalAuth = fecharModalAuth;
window.logarFirebase = logarFirebase;
window.criarContaFirebase = criarContaFirebase;
window.fecharPreview = fecharPreview;
window.gerarPDF = gerarPDF;