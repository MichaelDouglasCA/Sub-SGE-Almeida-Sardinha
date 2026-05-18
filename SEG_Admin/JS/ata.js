
    /* Modelos mantidos para brevidade */
    const modelosAtas = {
        conselho: { pauta: "CONSELHO DE CLASSE - ANÁLISE DE RENDIMENTO", texto: "Iniciou-se a reunião com a análise detalhada do rendimento escolar referente ao período letivo em curso. Os professores regentes apresentaram os resultados, identificando estudantes com desempenho abaixo da média e discutindo as prováveis causas da defasagem..." },
        preconselho: { pauta: "PRÉ-CONSELHO PEDAGÓGICO - LEVANTAMENTO DE DADOS", texto: "Realizou-se o levantamento prévio de notas, frequências e ocorrências disciplinares. A equipe docente e coordenação pedagógica analisaram os indicadores de cada turma..." },
        admin: { pauta: "REUNIÃO ADMINISTRATIVA ORDINÁRIA", texto: "A pauta concentrou-se na organização administrativa e manutenção da infraestrutura escolar..." },
        pedagogico: { pauta: "COORDENAÇÃO PEDAGÓGICA - ALINHAMENTO BNCC", texto: "A equipe docente reuniu-se para realizar o alinhamento dos planos de curso e planos de aula às competências e habilidades propostas pela BNCC..." },
        formacao: { pauta: "FORMAÇÃO CONTINUADA EM SERVIÇO", texto: "Pautou-se o estudo e discussão sobre práticas pedagógicas voltadas para a educação inclusiva..." },
        pais: { pauta: "REUNIÃO DE PAIS E MESTRES", texto: "A gestão escolar e corpo docente receberam os pais e responsáveis para apresentar o calendário escolar..." },
        indisciplina: { pauta: "GESTÃO DE CONVIVÊNCIA", texto: "Reunião extraordinária para analisar casos específicos de indisciplina recorrente que afetam o ambiente pedagógico..." }
    };

    function aplicarModelo() {
        const chave = document.getElementById('selectModelo').value;
        if (!chave) return;
        const textareaOutput = document.getElementById('outputTexto');
        if (textareaOutput.value.length > 20 && !confirm("Substituir o texto atual pelo modelo?")) {
            document.getElementById('selectModelo').value = ""; return;
        }
        document.getElementById('pauta').value = modelosAtas[chave].pauta;
        textareaOutput.value = modelosAtas[chave].texto;
        saveToLocalStorage();
    }

    function limparTexto() {
        if(confirm("Deseja limpar todo o texto da ata?")) {
            document.getElementById('outputTexto').value = "";
            saveToLocalStorage();
        }
    }

    /* FIREBASE CONFIG */
    const firebaseConfig = {
        apiKey: "AIzaSyDsZ19-3h_2vgkGXs0qxPYkslwd93sq-S0",
        authDomain: "pibid-d8d73.firebaseapp.com",
        projectId: "pibid-d8d73",
        storageBucket: "pibid-d8d73.firebasestorage.app",
        messagingSenderId: "1061664782089",
        appId: "1:1061664782089:web:af3ecfd0004315cb2245d8"
    };

    try {
        firebase.initializeApp(firebaseConfig);
        const db = firebase.firestore();
        db.collection("servidores").orderBy("nome").onSnapshot(snapshot => {
            renderizarListaServidores(snapshot);
        });
    } catch(e) { console.error("Firebase Error", e); }

    function renderizarListaServidores(snapshot) {
        const container = document.getElementById('listaServidores');
        container.innerHTML = ''; 
        if (snapshot.empty) return;

        snapshot.forEach(doc => {
            const s = doc.data();
            const servId = doc.id;
            const label = document.createElement('label');
            label.className = 'servidor-item';
            label.id = `label_${servId}`;
            label.setAttribute('data-nome', s.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
            
            label.innerHTML = `
                <input type="checkbox" class="chk-servidor" id="${servId}" data-nome="${s.nome}" data-cargo="${s.cargo || 'Servidor'}" data-funcao="${s.funcao || ''}" onchange="onServidorSelectionChange('${servId}')">
                <div class="info"><b>${s.nome}</b><span>${s.cargo || 'Servidor'} ${s.funcao ? '| '+s.funcao : ''}</span></div>
            `;
            container.appendChild(label);
        });
        restorePresentesFromStorage();
    }

    function filtrarServidores() {
        const termo = document.getElementById('searchServidor').value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        document.querySelectorAll('.servidor-item').forEach(item => {
            item.style.display = item.getAttribute('data-nome').includes(termo) ? 'flex' : 'none';
        });
    }

    function onServidorSelectionChange(id) {
        const checkbox = document.getElementById(id);
        document.getElementById(`label_${id}`).classList.toggle('selected', checkbox.checked);
        document.getElementById('contadorPresentes').innerText = `${document.querySelectorAll('.chk-servidor:checked').length} participante(s) selecionado(s).`;
        savePresentesToStorage();
    }

    /* -----------------------------------------------------------
       MOTOR DE FALA
    ----------------------------------------------------------- */
    let recognition; 
    let isRecording = false; 
    const textareaOutput = document.getElementById('outputTexto');
    const statusDot = document.getElementById('statusDot');
    const txtStatus = document.getElementById('statusText');

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechClass = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechClass();
        recognition.continuous = false; 
        recognition.interimResults = true; 
        recognition.lang = 'pt-BR';

        recognition.onstart = () => {
            statusDot.classList.add('active');
            txtStatus.innerText = "🎤 Ouvindo... Fale com clareza.";
            document.getElementById('startBtn').disabled = true;
            document.getElementById('stopBtn').disabled = false;
        };

        recognition.onend = () => {
            if (isRecording) {
                try { recognition.start(); } catch(err) {}
            } else {
                statusDot.classList.remove('active');
                txtStatus.innerText = "Microfone Desligado";
                document.getElementById('startBtn').disabled = false;
                document.getElementById('stopBtn').disabled = true;
            }
        };

        recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    let pedaco = event.results[i][0].transcript.trim();
                    pedaco = pedaco.charAt(0).toUpperCase() + pedaco.slice(1);
                    
                    if(textareaOutput.value.length > 0 && !textareaOutput.value.endsWith(" ") && !textareaOutput.value.endsWith("\n")) {
                        textareaOutput.value += " ";
                    }
                    textareaOutput.value += pedaco + ". ";
                    textareaOutput.scrollTop = textareaOutput.scrollHeight;
                    saveToLocalStorage();
                }
            }
        };
    } else {
        txtStatus.innerText = "❌ Navegador não suporta voz.";
        document.getElementById('startBtn').disabled = true;
    }

    function toggleRecording(start) {
        if(!recognition) return;
        isRecording = start;
        if (start) recognition.start();
        else recognition.stop();
    }

    /* -----------------------------------------------------------
       IMPRESSÃO, PREVIEW E ENVIO DE E-MAIL
    ----------------------------------------------------------- */
    function gerarAtaParaPrevisualizacao() {
        if(isRecording) toggleRecording(false);

        const pauta = document.getElementById('pauta').value;
        const dataAta = document.getElementById('dataAta').value;
        const horaAta = document.getElementById('horaAta').value;
        const presentes = Array.from(document.querySelectorAll('.chk-servidor:checked'));

        if (!dataAta || !horaAta || !pauta || presentes.length === 0) {
            alert("⚠️ Preencha Data, Hora, Pauta e selecione ao menos 1 participante.");
            return;
        }

        const dataObj = new Date(dataAta + 'T00:00:00');
        const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
        const nomes = presentes.map(chk => chk.getAttribute('data-nome')).join('; ');
        const texto = textareaOutput.value.trim() || "(Nenhuma deliberação registrada).";

        let htmlAta = `
            <div class="ata-print-body">
                <div class="ata-print-header">
                    <h2 style="margin:0; font-size: 13pt;">ESTADO DO TOCANTINS</h2>
                    <h3 style="margin:0; font-size: 11pt;">ESCOLA ESTADUAL ALMEIDA SARDINHA - ITACAJÁ-TO</h3>
                </div>

                <div class="ata-print-title">ATA DE REUNIÃO - PAUTA: ${pauta.toUpperCase()}</div>

                <div style="text-indent: 2cm; margin-bottom: 15px;">
                    Ao(s) <strong>${dataObj.getDate()}</strong> dia(s) do mês de <strong>${meses[dataObj.getMonth()]}</strong> de <strong>${dataObj.getFullYear()}</strong>, 
                    com início às <strong>${horaAta}</strong>, nas dependências da <strong>Escola Estadual Almeida Sardinha</strong>, INEP 17028809, 
                    reuniu-se a equipe escolar composta pelos membros: ${nomes}. 
                    Pauta principal: <strong>${pauta}</strong>.
                </div>

                <div style="margin-bottom: 15px;"><strong>DELIBERAÇÕES:</strong> ${texto}</div>

                <div style="margin-bottom: 30px;">
                    Nada mais havendo a tratar, eu lavrei a presente ata que, após lida e aprovada, segue assinada confirmando a veracidade dos fatos.
                </div>

                <div class="signature-grid">
                    ${presentes.map(chk => `
                        <div class="sig-box">
                            <div class="sig-line"></div>
                            <div class="sig-name">${chk.getAttribute('data-nome')}</div>
                            <div class="sig-role">${chk.getAttribute('data-cargo')} ${chk.getAttribute('data-funcao') ? '/ '+chk.getAttribute('data-funcao') : ''}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="preview-actions no-print">
                <button class="btn" style="background: var(--primary); color: white; flex: 1;" onclick="window.print()">
                    🖨️ Imprimir / Salvar PDF
                </button>
                <button class="btn" style="background: #0284c7; color: white; flex: 1;" onclick="enviarEmailJulieta()">
                    📧 Enviar p/ Coordenação (Julieta)
                </button>
                <button class="btn btn-stop" style="flex: 1;" onclick="location.reload()">
                    ⏹ Voltar ao Editor
                </button>
            </div>
        `;

        document.getElementById('ataPreview').innerHTML = htmlAta;
        document.getElementById('setupPanel').style.display = 'none';
        document.getElementById('ataPreview').style.display = 'block';
        window.scrollTo(0, 0);
    }

    /* Função que monta o e-mail automático */
    function enviarEmailJulieta() {
        const pauta = document.getElementById('pauta').value;
        const dataAta = document.getElementById('dataAta').value;
        
        // Formata a data para dd/mm/yyyy
        const dataFormatada = dataAta.split('-').reverse().join('/');
        
        const email = "julietassilva2023@seduc.to.gov.br";
        const assunto = encodeURIComponent(`Ata de Reunião: ${pauta} - ${dataFormatada}`);
        const corpo = encodeURIComponent(
            `Olá Julieta,\n\n` +
            `Segue em anexo a ata da reunião referente a: ${pauta}.\n\n` +
            `(Nota: O arquivo PDF da ata foi gerado pelo sistema. Por favor, confirme o recebimento.)\n\n` +
            `Atenciosamente.`
        );

        alert("Seu aplicativo de e-mail será aberto agora. \n\n⚠️ IMPORTANTE: O sistema não consegue anexar o PDF sozinho. Você precisa anexar o PDF salvo antes de clicar em enviar.");
        
        window.location.href = `mailto:${email}?subject=${assunto}&body=${corpo}`;
    }

    /* Salvamento Local */
    function saveToLocalStorage() {
        localStorage.setItem('ata_pauta', document.getElementById('pauta').value);
        localStorage.setItem('ata_texto', textareaOutput.value);
        document.getElementById('saveStatus').style.display = 'block';
        setTimeout(() => document.getElementById('saveStatus').style.display = 'none', 1500);
    }

    function savePresentesToStorage() {
        const selecionados = Array.from(document.querySelectorAll('.chk-servidor:checked')).map(chk => chk.id);
        localStorage.setItem('ata_presentes', JSON.stringify(selecionados));
    }

    function restorePresentesFromStorage() {
        try {
            const salvos = JSON.parse(localStorage.getItem('ata_presentes') || "[]");
            salvos.forEach(id => {
                const chk = document.getElementById(id);
                if (chk) {
                    chk.checked = true;
                    document.getElementById(`label_${id}`).classList.add('selected');
                }
            });
            document.getElementById('contadorPresentes').innerText = `${salvos.length} participante(s) selecionado(s).`;
        } catch(e){}
    }

    window.addEventListener('DOMContentLoaded', () => {
        const agora = new Date();
        document.getElementById('dataAta').value = agora.toISOString().split('T')[0];
        document.getElementById('horaAta').value = agora.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'});
        if (localStorage.getItem('ata_pauta')) document.getElementById('pauta').value = localStorage.getItem('ata_pauta');
        if (localStorage.getItem('ata_texto')) textareaOutput.value = localStorage.getItem('ata_texto');
        document.getElementById('pauta').addEventListener('input', saveToLocalStorage);
        textareaOutput.addEventListener('input', saveToLocalStorage);
    });
