
    const STORAGE_KEY = "lab_relatorio_almeida_sardinha_v8";
    let toastTimeout;

    // ----- SISTEMA DE TEMA (CLARO/ESCURO) -----
    function initTheme() {
      const savedTheme = localStorage.getItem('theme_almeida');
      if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        updateThemeIcon(true);
      }
    }

    function toggleTheme() {
      const isDark = document.body.classList.toggle('dark-mode');
      localStorage.setItem('theme_almeida', isDark ? 'dark' : 'light');
      updateThemeIcon(isDark);
    }

    function updateThemeIcon(isDark) {
      const btn = document.getElementById('themeBtn');
      if (isDark) {
        btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41.39.39 1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41.39.39 1.03.39 1.41 0l1.06-1.06z"/></svg>`;
      } else {
        btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"/></svg>`;
      }
    }
    initTheme();
    // ------------------------------------------

    const horariosFixos = [
      { numero: "1ª Aula", hora: "13:00" },
      { numero: "2ª Aula", hora: "13:48" },
      { numero: "3ª Aula", hora: "14:36" },
      { numero: "4ª Aula", hora: "15:24" },
      { numero: "5ª Aula", hora: "16:12" }
    ];

    const nomesDiasSemana = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

    // FUNÇÃO QUE VERIFICA SE É FERIADO
    function isFeriado(dataObj) {
      const ano = dataObj.getFullYear();
      const mes = String(dataObj.getMonth() + 1).padStart(2, "0");
      const dia = String(dataObj.getDate()).padStart(2, "0");
      const mesDia = `${mes}-${dia}`;
      const dataCompleta = `${ano}-${mes}-${dia}`;
      
      // Feriados Nacionais Fixos e Dia do Professor
      const feriadosFixos = ['01-01', '04-21', '05-01', '09-07', '10-12', '10-15', '11-02', '11-15', '12-25'];
      // Feriados Móveis 2026
      const feriadosMoveis2026 = ['2026-02-16', '2026-02-17', '2026-04-03', '2026-06-04'];
      
      return feriadosFixos.includes(mesDia) || feriadosMoveis2026.includes(dataCompleta);
    }

    function showToast(msg) {
      const toast = document.getElementById("toast");
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => toast.classList.remove("show"), 3000);
    }

    function formatarDataBR(dataStr) {
      if (!dataStr) return "";
      const [ano, mes, dia] = dataStr.split("-");
      return `${dia}/${mes}/${ano}`;
    }

    function toISODate(dateObj) {
      const ano = dateObj.getFullYear();
      const mes = String(dateObj.getMonth() + 1).padStart(2, "0");
      const dia = String(dateObj.getDate()).padStart(2, "0");
      return `${ano}-${mes}-${dia}`;
    }

    function ajustarParaSegundaFeira(dataString) {
      if (!dataString) return "";
      const dataSelecionada = new Date(dataString + "T12:00:00");
      const diaDaSemana = dataSelecionada.getDay();
      const diferenca = dataSelecionada.getDate() - diaDaSemana + (diaDaSemana === 0 ? -6 : 1);
      const segundaFeira = new Date(dataSelecionada.setDate(diferenca));
      return toISODate(segundaFeira);
    }

    function getDadosFormulario() {
      return {
        tipoPeriodo: document.getElementById("tipoPeriodo").value,
        professor: document.getElementById("professor").value,
        turma: document.getElementById("turma").value,
        disciplina: document.getElementById("disciplina").value,
        dataSemana: document.getElementById("dataSemana").value,
        atividadeGeral: document.getElementById("atividadeGeral").value,
        observacoesGerais: document.getElementById("observacoesGerais").value,
        weekHtml: document.getElementById("weekGrid").innerHTML
      };
    }

    function salvarDados() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getDadosFormulario()));
    }

    function toggleAulaVisual(checkbox) {
      const label = checkbox.closest('.aula-item');
      if(checkbox.checked) {
        label.classList.add('active');
      } else {
        label.classList.remove('active');
      }
    }

    function religarEventosSemana() {
      document.querySelectorAll(".check-aula").forEach(check => {
        toggleAulaVisual(check);
        check.addEventListener("change", function() {
          toggleAulaVisual(this);
          atualizarContadores();
          salvarDados();
        });
      });
    }

    function atualizarContadores() {
      document.querySelectorAll(".day-card").forEach(card => {
        const qtd = card.querySelectorAll(".check-aula:checked").length;
        const counter = card.querySelector(".counter");
        if (counter) counter.textContent = `${qtd} aula(s)`;
      });
    }

    function removerErrosVisuais() {
      document.querySelectorAll('.error-border').forEach(el => el.classList.remove('error-border'));
    }

    function montarPeriodo() {
      const dataInput = document.getElementById("dataSemana");
      const tipoPeriodo = document.getElementById("tipoPeriodo").value;
      
      if (!dataInput.value) return;
      
      removerErrosVisuais();
      const weekGrid = document.getElementById("weekGrid");
      weekGrid.innerHTML = "";

      let diasParaMontar = [];

      if (tipoPeriodo === 'semanal') {
        const segundaStr = ajustarParaSegundaFeira(dataInput.value);
        dataInput.value = segundaStr; 
        const dataBase = new Date(segundaStr + "T12:00:00");
        
        for (let i = 0; i < 5; i++) {
          let novoDia = new Date(dataBase);
          novoDia.setDate(dataBase.getDate() + i);
          diasParaMontar.push(novoDia);
        }
      } else {
        const dataBase = new Date(dataInput.value + "T12:00:00");
        const ano = dataBase.getFullYear();
        const mes = dataBase.getMonth();
        const ultimoDiaMes = new Date(ano, mes + 1, 0).getDate();

        dataInput.value = `${ano}-${String(mes+1).padStart(2,'0')}-01`;

        for (let dia = 1; dia <= ultimoDiaMes; dia++) {
          let dataIteracao = new Date(ano, mes, dia, 12, 0, 0);
          let diaSemana = dataIteracao.getDay();
          if (diaSemana !== 0 && diaSemana !== 6) {
            diasParaMontar.push(dataIteracao);
          }
        }
      }

      diasParaMontar.forEach((dataObj) => {
        const diaNome = nomesDiasSemana[dataObj.getDay()];
        const dataStrIso = toISODate(dataObj);
        const ehFeriado = isFeriado(dataObj);
        
        const cardClass = ehFeriado ? "day-card holiday-card" : "day-card";
        const badgeFeriado = ehFeriado ? `<span class="badge-feriado">Feriado</span>` : "";

        const aulasHtml = horariosFixos.map(aula => `
          <label class="aula-item">
            <div class="aula-txt">
              <strong>${aula.numero}</strong>
              <span style="opacity: 0.7;">${aula.hora}</span>
            </div>
            <input type="checkbox" class="check-aula" 
                   data-dia="${diaNome}" data-data="${dataStrIso}" 
                   data-aula="${aula.numero}" data-hora="${aula.hora}" data-feriado="${ehFeriado}">
            <span style="font-size: 16px; opacity: 0.5;">✓</span>
          </label>
        `).join("");

        const card = document.createElement("div");
        card.className = cardClass;
        card.innerHTML = `
          <div class="day-head">
            <strong>${diaNome} ${badgeFeriado}</strong>
            <span>${formatarDataBR(dataStrIso)}</span>
          </div>
          <div class="day-actions">
            <div>
              <button type="button" class="mini-btn" onclick="marcarDia(this, true)">Todas</button>
              <button type="button" class="mini-btn" onclick="marcarDia(this, false)" style="opacity:0.6;">Limpar</button>
            </div>
            <div class="counter">0 aula(s)</div>
          </div>
          <div class="aulas">${aulasHtml}</div>
        `;
        weekGrid.appendChild(card);
      });

      religarEventosSemana();
      salvarDados();
      showToast(tipoPeriodo === 'semanal' ? "✅ Semana ajustada e montada!" : "✅ Mês montado com sucesso!");
    }

    document.getElementById("dataSemana").addEventListener("change", montarPeriodo);
    document.getElementById("tipoPeriodo").addEventListener("change", montarPeriodo);

    function marcarDia(botao, marcar) {
      const card = botao.closest(".day-card");
      card.querySelectorAll(".check-aula").forEach(c => {
        // LÓGICA NOVA: Se for para marcar e for feriado, pula!
        if (marcar && c.dataset.feriado === "true") return; 
        
        c.checked = marcar;
        toggleAulaVisual(c);
      });
      atualizarContadores();
      salvarDados();
    }

    function marcarTodasSemana() {
      document.querySelectorAll(".check-aula").forEach(c => { 
        // LÓGICA NOVA: Ao clicar em marcar tudo, ignora os feriados
        if (c.dataset.feriado === "true") return; 
        
        c.checked = true; 
        toggleAulaVisual(c); 
      });
      atualizarContadores();
      salvarDados();
    }

    function desmarcarTodasSemana() {
      document.querySelectorAll(".check-aula").forEach(c => { c.checked = false; toggleAulaVisual(c); });
      atualizarContadores();
      salvarDados();
    }

    function coletarUsos() {
      const usos = [];
      const atividadeGlobal = document.getElementById("atividadeGeral").value.trim() || "Uso pedagógico do laboratório";
      
      document.querySelectorAll(".day-card").forEach(card => {
        card.querySelectorAll(".check-aula:checked").forEach(check => {
          usos.push({
            diaSemana: check.dataset.dia, data: check.dataset.data,
            aula: check.dataset.aula, hora: check.dataset.hora, atividade: atividadeGlobal,
            isFeriado: check.dataset.feriado === "true"
          });
        });
      });
      return usos.sort((a, b) => a.data === b.data ? a.hora.localeCompare(b.hora) : a.data.localeCompare(b.data));
    }

    function gerarDocumento() {
      removerErrosVisuais();
      const professor = document.getElementById("professor");
      const turma = document.getElementById("turma");
      const disciplina = document.getElementById("disciplina").value.trim();
      const dataSemana = document.getElementById("dataSemana");
      const atividadeGeral = document.getElementById("atividadeGeral");
      const observacoesGerais = document.getElementById("observacoesGerais").value.trim();

      let hasError = false;
      [professor, turma, dataSemana, atividadeGeral].forEach(el => {
        if(!el.value.trim()) { el.classList.add('error-border'); hasError = true; }
      });

      if (hasError) { showToast("⚠️ Preencha os campos obrigatórios marcados em vermelho."); return; }

      const usos = coletarUsos();
      if (usos.length === 0) { showToast("⚠️ Marque pelo menos uma aula utilizada no período."); return; }

      const primeiraDataFmt = formatarDataBR(usos[0].data);
      const ultimaDataFmt = formatarDataBR(usos[usos.length - 1].data);

      // ==========================================
      // NOVA LÓGICA: AGRUPAMENTO DE AULAS POR DIA (Para não poluir o mensal)
      // ==========================================
      const usosAgrupados = [];
      let atual = null;

      usos.forEach(uso => {
        if (!atual || atual.data !== uso.data || atual.atividade !== uso.atividade) {
          if (atual) usosAgrupados.push(atual);
          atual = {
            diaSemana: uso.diaSemana,
            data: uso.data,
            aulas: [uso.aula.replace("ª Aula", "ª")], // Fica só "1ª" para economizar espaço
            atividade: uso.atividade,
            isFeriado: uso.isFeriado
          };
        } else {
          atual.aulas.push(uso.aula.replace("ª Aula", "ª"));
        }
      });
      if (atual) usosAgrupados.push(atual);

      // Monta as linhas da tabela agrupadas
      const linhas = usosAgrupados.map((uso, idx) => {
        const classeFeriado = uso.isFeriado ? 'class="tr-feriado"' : '';
        const aulasStr = uso.aulas.join(", ") + (uso.aulas.length > 1 ? " Aulas" : " Aula");
        
        return `
          <tr ${classeFeriado}>
            <td>${idx + 1}</td>
            <td>${uso.diaSemana}</td>
            <td>${formatarDataBR(uso.data)}</td>
            <td>${aulasStr}</td>
            <td>${uso.atividade} ${uso.isFeriado ? '(Feriado / Reposição)' : ''}</td>
          </tr>
        `;
      }).join("");

      document.getElementById("documentoGerado").innerHTML = `
        <div class="doc-logos">
          <img src="../Assets/Imagens/logo-seduc.jpg" alt="Seduc" onerror="this.style.display='none'">
          <img src="../Assets/Imagens/logo-escola.jpg" alt="Escola" onerror="this.style.display='none'">
          <img src="../Assets/Imagens/logo-unitins.png" alt="UNITINS" onerror="this.style.display='none'">
        </div>

        <div class="doc-school-info">
          <strong>ESCOLA ESTADUAL ALMEIDA SARDINHA</strong><br>
          Código INEP: 17028809 | Localização: Urbana | Dependência Adm.: Estadual<br>
          Rua B, S/Nº, Centro - Itacajá - TO - CEP: 77.720-000<br>
          Telefone: (63) 3439-1222 | E-mail: almeidasardinha@ue.seduc.to.gov.br
        </div>

        <div class="doc-title">Relatório de Uso do Laboratório de Informática</div>

        <div class="doc-box-info">
          <div class="doc-info"><strong>Professor(a) Responsável</strong><span>${professor.value}</span></div>
          <div class="doc-info"><strong>Turma / Disciplina</strong><span>${turma.value} ${disciplina ? ` - ${disciplina}` : ""}</span></div>
          <div class="doc-info"><strong>Total de Aulas Reg.</strong><span>${usos.length}</span></div>
        </div>

        <div class="doc-text">
          <p>
            Referente ao período letivo registrado de <strong>${primeiraDataFmt}</strong> a
            <strong>${ultimaDataFmt}</strong>, atesta-se o uso regular do laboratório de informática desta instituição educacional (equipamentos cedidos pela UNITINS). O ambiente foi utilizado para fins pedagógicos durante o turno de aula estabelecido.
          </p>
          <p>
            O uso ocorreu sob orientação e supervisão do(a) professor(a) regente, sendo desenvolvidas as atividades detalhadas no quadro descritivo abaixo:
          </p>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 5%;">Nº</th>
              <th style="width: 20%;">Dia da Semana</th>
              <th style="width: 15%;">Data</th>
              <th style="width: 20%;">Aulas Utilizadas</th>
              <th style="width: 40%;">Atividade Realizada</th>
            </tr>
          </thead>
          <tbody>${linhas}</tbody>
        </table>

        <div class="doc-text">
          <p>
            <strong>Observações e Condições Técnicas:</strong><br>
            ${observacoesGerais ? observacoesGerais.replace(/\n/g, "<br>") : "Laboratório entregue e recebido em conformidade para as práticas pedagógicas dos dias registrados, sem ressalvas técnicas a declarar."}
          </p>
          <p>
            E por ser expressão da verdade, lavra-se este relatório que segue assinado pelos responsáveis para os devidos fins de registro e comprovação.
          </p>
        </div>

        <div class="assinaturas">
          <div class="assinatura">
            ${professor.value}<br>
            <span style="font-weight: normal; font-size: 10pt;">Professor(a) Regente</span>
          </div>
          <div class="assinatura">
            <br>
            <span style="font-weight: normal; font-size: 10pt;">Direção / Coordenação da Unidade Escolar</span>
          </div>
        </div>
      `;
      showToast("📄 Relatório gerado com sucesso!");
    }

    function limparTudo() {
      if (!confirm("Deseja realmente apagar todos os dados inseridos?")) return;
      localStorage.removeItem(STORAGE_KEY);
      document.querySelectorAll("input:not([readonly]), textarea, select").forEach(el => {
        if(el.id === 'tipoPeriodo') el.value = 'semanal';
        else el.value = "";
      });
      document.getElementById("weekGrid").innerHTML = `<div style="grid-column: 1/-1; text-align: center; opacity: 0.6; padding: 20px; border: 2px dashed var(--border); border-radius: 12px;">Aguardando seleção da Data de Referência...</div>`;
      document.getElementById("documentoGerado").innerHTML = `
        <div class="empty-state">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
          <br><strong>O documento será exibido aqui.</strong>
        </div>`;
      removerErrosVisuais();
      showToast("🧹 Todos os dados foram limpos.");
    }

    function carregarDados() {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (!salvo) return;
      try {
        const dados = JSON.parse(salvo);
        document.getElementById("tipoPeriodo").value = dados.tipoPeriodo || "semanal";
        document.getElementById("professor").value = dados.professor || "";
        document.getElementById("turma").value = dados.turma || "";
        document.getElementById("disciplina").value = dados.disciplina || "";
        document.getElementById("dataSemana").value = dados.dataSemana || "";
        document.getElementById("atividadeGeral").value = dados.atividadeGeral || "";
        document.getElementById("observacoesGerais").value = dados.observacoesGerais || "";
        if (dados.weekHtml && dados.weekHtml.includes("day-card")) {
          document.getElementById("weekGrid").innerHTML = dados.weekHtml;
          religarEventosSemana();
          atualizarContadores();
        }
      } catch (e) { console.error("Erro ao carregar dados salvos"); }
    }

    document.querySelectorAll("input, textarea, select").forEach(el => {
      el.addEventListener("input", function() {
        if (this.id !== 'dataSemana' && this.id !== 'tipoPeriodo') salvarDados(); 
      });
    });

    carregarDados();
  