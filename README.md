```

### Rodando a Aplicação

1. Clone este repositório:
   ```bash
   git clone [https://github.com/MichaelDouglasCA/Sub-SGE-Almeida-Sardinha.git](https://github.com/MichaelDouglasCA/Sub-SGE-Almeida-Sardinha.git)

```

2. Abra a pasta do projeto em seu editor de código (ex: VS Code).
3. Inicie o servidor local (ex: clique em "Go Live" com a extensão Live Server).
4. Acesse o portal e crie sua primeira conta de teste.

---

## 👨‍💻 Desenvolvedor

**Michael Douglas**

* Sistema EdTech Pro © 2026
* GitHub: [@MichaelDouglasCA](https://github.com/MichaelDouglasCA)

---

> Desenvolvido para a **Escola Estadual Almeida Sardinha** - ItacajáAqui está uma sugestão completa e estruturada de `README.md` baseada no código e nas funcionalidades do seu sistema. Você pode salvar este conteúdo em um arquivo chamado `README.md` na raiz do seu projeto.

---

# 📚 Portal do Professor - E.E. Almeida Sardinha

Ambiente de Gestão Educacional unificado, fluido e seguro, desenvolvido para centralizar o planejamento, gerenciar avaliações e acompanhar o desempenho das turmas e agendamentos de recursos da escola.

---

## ✨ Funcionalidades

O sistema conta com um ecossistema de módulos focados na produtividade do corpo docente:

* **🔐 Autenticação Integrada:** Login, Cadastro e Recuperação de senha utilizando Firebase Auth.
* **👥 Controle de Usuários:** Registro automático de novos professores no banco de dados (Firestore) com atribuição de permissões (`role: "user"`).
* **📅 Sistema de Agendamentos (EduReserva):** Carrossel interativo em tempo real mostrando reservas de recursos (laboratórios, projetores, etc.) para o dia atual e o dia seguinte.
* **📝 Construtor de Avaliações:** Geração de provas, atividades estruturadas e gabaritos OMR.
* **📋 Planos de Aulas:** Criação de planos detalhados com acesso a banco de atividades.
* **🧠 Geradores PAI e PEI:** Elaboração automatizada de Planos Pedagógicos de Atendimento Individualizado e Planos Educacionais Individualizados.
* **📊 Gerador de Relatórios:** Emissão de boletins estatísticos e análise de desempenho da turma.
* **📂 Criador de ANP & Pauta:** Registro de Atividades Não Presenciais e documentação de encontros pedagógicos coletivos.

---

## 🚀 Tecnologias Utilizadas

O projeto foi construído utilizando tecnologias modernas e escaláveis no Front-end e Back-end (BaaS):

* **Front-end:**
* HTML5 & CSS3
* [Tailwind CSS](https://tailwindcss.com/) (via CDN) para estilização rápida e responsiva.
* JavaScript Vanilla (ES6 Modules).
* [FontAwesome](https://fontawesome.com/) para iconografia.


* **Back-end & Banco de Dados (BaaS):**
* [Firebase Authentication](https://firebase.google.com/docs/auth) (E-mail e Senha).
* [Firebase Cloud Firestore](https://firebase.google.com/docs/firestore) (Banco de dados NoSQL em tempo real).



---

## 📁 Estrutura de Diretórios (Base)

```text
📦 professor-aulas
 ┣ 📂 Assets
 ┃ ┣ 📂 CSS
 ┃ ┃ ┗ 📜 index.css
 ┃ ┗ 📂 Scripts
 ┃   ┗ 📜 index.js
 ┣ 📂 Banco_Dados
 ┃ ┣ 📜 dadosGlobais.js
 ┃ ┗ 📜 FirebaseConfig.js
 ┣ 📂 SEG_Admin
 ┃ ┣ 📜 ata_alemida_sardinha.html
 ┃ ┣ 📜 carimbo.html
 ┃ ┣ 📜 ponto.html
 ┣ 📂 SEG_Prof
 ┃ ┣ 📜 EduReserva.html
 ┃ ┣ 📜 gerador_provas.html
 ┃ ┣ 📜 planos_aula.html
 ┃ ┣ 📜 gerador_pai.html
 ┃ ┣ 📜 gerador_pei.html
 ┃ ┣ 📜 anp.html
 ┃ ┣ 📜 pauta_planejamento.html
 ┃ ┗ 📜 relatórios.html
 ┗ 📜 index.html (Página Principal)

```

---

## 🛠️ Como Executar o Projeto

### Pré-requisitos

* Um navegador web moderno (Chrome, Edge, Firefox, etc.).
* Um servidor local para testar os módulos ES6 do JavaScript (como a extensão *Live Server* do VS Code).
* Uma conta no [Firebase](https://console.firebase.google.com/) com um projeto configurado.

### Configurando o Firebase

1. Crie um projeto no Firebase.
2. Ative o **Authentication** (Provedor: E-mail/Senha).
3. Ative o **Firestore Database** e configure as regras de segurança básicas.
4. Gere as credenciais web do projeto.
5. No seu projeto local, acesse a pasta `Banco_Dados/` e certifique-se de que o arquivo `FirebaseConfig.js` está exportando suas credenciais corretamente:

```javascript
// Exemplo do arquivo Banco_Dados/FirebaseConfig.js
export const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID"
};

```

### Rodando a Aplicação

1. Clone este repositório:
```bash
git clone [https://github.com/MichaelDouglasCA/Sub-SGE-Almeida-Sardinha.git](https://github.com/MichaelDouglasCA/Sub-SGE-Almeida-Sardinha.git)

```


2. Abra a pasta do projeto em seu editor de código (ex: VS Code).
3. Inicie o servidor local (ex: clique em "Go Live" com a extensão Live Server).
4. Acesse o portal e crie sua primeira conta de teste.

---

## 👨‍💻 Desenvolvedor

**Michael Douglas**

* Sistema EdTech Pro © 2026
* GitHub: [@MichaelDouglasCA](https://github.com/MichaelDouglasCA)

---

> Desenvolvido para a **Escola Estadual Almeida Sardinha** - Itacajá/TO.

```