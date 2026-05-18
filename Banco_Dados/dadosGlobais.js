// ==========================================
// ARQUIVO DE CONFIGURAÇÃO GLOBAL (dadosGlobais.js)
// Atualize estes dados anualmente
// ==========================================

export const textoReferenciasPadrao = `UNIVERSIDADE FEDERAL DE JUIZ DE FORA (UFJF). Centro de Políticas Públicas e Avaliação da Educação (CAEd). Plataforma CAEd Digital. Juiz de Fora: CAEd/UFJF, 2026. Disponível em: [Inserir URL completa da plataforma]. Acesso em: 8 abr. 2026.

EDITORA MODERNA. Plataforma Aprova Brasil: Soluções Modernas. São Paulo: Editora Moderna, 2026. Disponível em: [Inserir URL completa da plataforma]. Acesso em: 8 abr. 2026.

EDITORA MODERNA. Material Pedagógico Aprova Brasil. São Paulo: Editora Moderna, 2026.

[NOME DA INSTITUIÇÃO OU EDITORA]. GPS Socioemocional. [Cidade de publicação]: [Editora], 2026.

ESCOLA ESTADUAL ALMEIDA SARDINHA. Projeto Político Pedagógico. Itacajá - TO, 2026.

TOCANTINS. Secretaria de Estado da Educação. Plano de Curso: Ensino Médio Integrado em Informática e Agronegócio. Palmas: SEDUC-TO, 2026.

TOCANTINS. Secretaria de Estado da Educação. Reordenamento da Educação de Jovens e Adultos (EJA). Palmas: SEDUC-TO, 2026.

TOCANTINS. Secretaria de Estado da Educação. Matriz de Recomposição das Habilidades. Palmas: SEDUC-TO, 2026.

TOCANTINS. Secretaria de Estado da Educação. Documento Orientador da Jornada Ampliada. Palmas: SEDUC-TO, 2026.

GRIÔ EDUCACIONAL. Coleção Minha África Brasileira e Povos Indígenas. São Paulo: Griô Educacional, 2026.

[NOME DA EDITORA]. Coleção Escola das Emoções. [Cidade de publicação]: [Editora], 2026.

BRASIL. Ministério da Educação. Caderno Inovador Curricular das Escolas das Adolescências. Brasília: MEC, 2026.

TOCANTINS. Secretaria de Estado da Educação. Manual Pedagógico de Contextualização com o Currículo Escolar e Matriz de Referência do PNAE-TO. Palmas: SEDUC-TO, 2026.

BRASIL. Ministério da Educação. Normas sobre Computação na Educação Básica – Complemento à Base Nacional Comum Curricular (BNCC). Resolução CNE/CEB nº 1, de 4 de outubro de 2022. Brasília: MEC, 2022.`;

export const feriadosFixos = {
    '01-01': 'Confraternização Universal (Ano Novo)',
    '02-17': 'Carnaval',
    '03-18': 'Autonomia do Tocantins',
    '04-03': 'Paixão de Cristo',
    '04-05': 'Páscoa',
    '04-21': 'Tiradentes',
    '05-01': 'Dia do Trabalho',
    '06-04': 'Corpus Christi',
    '09-07': 'Independência do Brasil',
    '10-12': 'Nossa Senhora Aparecida / Dia das Crianças',
    '10-15': 'Dia do Professor',
    '11-02': 'Finados',
    '11-15': 'Proclamação da República',
    '11-20': 'Consciência Negra',
    '12-25': 'Natal'
};

export const sabadosLetivos = ['02-07', '04-11', '05-09', '08-08', '08-29', '09-19', '11-14', '11-28', '12-05'];

export const materiasTecnicas = [
    "INFORMÁTICA BÁSICA APLICADA", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES",
    "LINGUAGEM PARA DESENVOLVIMENTO WEB I", "LINGUAGEM PARA DESENVOLVIMENTO WEB II",
    "INTRODUÇÃO A REDES DE COMPUTADORES", "REDES DE COMPUTADORES",
    "INTRODUÇÃO À ALGORITIMOS", "LÓGICA DE PROGRAMAÇÃO I",
    "MONTAGEM E MANUTENÇÃO DE COMPUTADORES.", "SISTEMAS OPERACIONAIS", "BANCO DE DADOS",
    "GESTÃO DE NEGÓCIOS E EMPREENDEDORISMO", "MARKENTING RURAL",
    "CADEIA PRODUTIVA ANIMAL", "LOGÍSTICA E DISTRIBUIÇÃO", "GESTÃO DE EMPRESAS RURAIS"
];

export const disciplinasPorTurma = {
    "14.01/EMI.VESP-ANL": ["ARTE", "GESTÃO DE NEGÓCIOS E EMPREENDEDORISMO", "QUÍMICA", "MATEMÁTICA", "INFORMÁTICA BÁSICA APLICADA", "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES", "LÍNGUA INGLESA", "EDUCAÇÃO FÍSICA", "FÍSICA", "SOCIOLOGIA", "BIOLOGIA", "LÍNGUA PORTUGUESA E SUAS LITERATURAS", "GEOGRAFIA", "LINGUAGEM PARA DESENVOLVIMENTO WEB I", "INTRODUÇÃO A REDES DE COMPUTADORES", "FILOSOFIA", "INTRODUÇÃO À ALGORITIMOS", "HISTÓRIA", "PROJETO DE VIDA"],
    "24.01/EMI.VESP-ANL": ["QUÍMICA", "REDES DE COMPUTADORES", "GEOGRAFIA", "BIOLOGIA", "HISTÓRIA", "LÓGICA DE PROGRAMAÇÃO I", "EDUCAÇÃO FÍSICA", "LÍNGUA INGLESA", "MONTAGEM E MANUTENÇÃO DE COMPUTADORES.", "LÍNGUA PORTUGUESA E SUAS LITERATURAS", "MATEMÁTICA", "FÍSICA", "SOCIOLOGIA", "INFORMÁTICA BÁSICA APLICADA", "FILOSOFIA", "ARTE", "SISTEMAS OPERACIONAIS", "INTRODUÇÃO À ALGORITIMOS", "PROJETO DE VIDA"],
    "34.01/EMI.VESP-ANL": ["MARKENTING RURAL", "BIOLOGIA", "CADEIA PRODUTIVA ANIMAL", "GEOGRAFIA", "QUÍMICA", "LOGÍSTICA E DISTRIBUIÇÃO", "LÍNGUA INGLESA", "ELABORAÇÃO DE PROJETOS E INICIAÇÃO CIENTÍFICA", "EDUCAÇÃO FÍSICA", "MATEMÁTICA", "GESTÃO DE EMPRESAS RURAIS", "LÍNGUA PORTUGUESA", "PROJETO DE VIDA", "SOCIOLOGIA", "HISTÓRIA", "FÍSICA"],
    "92.01/EF.VESP-ANL": ["MATEMÁTICA", "GEOGRAFIA", "HISTÓRIA", "CIÊNCIAS", "LÍNGUA PORTUGUESA", "EDUCAÇÃO FÍSICA", "ENSINO RELIGIOSO", "ARTE", "LÍNGUA INGLESA"],
    "16.01/EJA.2ºSEG.NOT-SEM1": ["CIÊNCIAS", "LÍNGUA PORTUGUESA", "GEOGRAFIA", "MUNDO DO TRABALHO", "MATEMÁTICA", "ARTE", "EDUCAÇÃO FÍSICA", "HISTÓRIA", "LÍNGUA INGLESA", "ENSINO RELIGIOSO"],
    "17.01/EJA.3ºSEG.NOT-SEM1": ["GEOGRAFIA", "FILOSOFIA", "LÍNGUA PORTUGUESA E SUAS LITERATURAS", "SOCIOLOGIA", "MATEMÁTICA", "ARTE", "LÍNGUA INGLESA", "EDUCAÇÃO FÍSICA", "QUÍMICA", "FÍSICA", "BIOLOGIA", "PROJETO INTEGRADOR I", "PROJETO INTEGRADOR II", "HISTÓRIA"],
    "27.01/EJA.3ºSEG.NOT-SEM1": ["LÍNGUA PORTUGUESA E SUAS LITERATURAS", "PROJETO INTEGRADOR I", "SOCIOLOGIA", "GEOGRAFIA", "BIOLOGIA", "FILOSOFIA", "EDUCAÇÃO FÍSICA", "ARTE", "MATEMÁTICA", "QUÍMICA", "FÍSICA", "HISTÓRIA", "LÍNGUA INGLESA", "PROJETO INTEGRADOR II"],
    "115.01/NOT.IFA.EJA.ANL": ["PROJETO INTEGRADOR I", "PROJETO INTEGRADOR II"],
    "115.02/NOT.IFA.EJA.ANL": ["PROJETO INTEGRADOR I", "PROJETO INTEGRADOR II"]
};

export const gradePorTurma = {
    "34.01/EMI.VESP-ANL": {
        "MARKENTING RURAL": [{ diaSemana: 1, hora: "13:00" }, { diaSemana: 2, hora: "14:40" }],
        "BIOLOGIA": [{ diaSemana: 1, hora: "13:50" }],
        "CADEIA PRODUTIVA ANIMAL": [{ diaSemana: 1, hora: "14:40" }, { diaSemana: 1, hora: "17:25" }],
        "GEOGRAFIA": [{ diaSemana: 1, hora: "15:45" }],
        "QUÍMICA": [{ diaSemana: 1, hora: "16:35" }, { diaSemana: 1, hora: "18:15" }],
        "LOGÍSTICA E DISTRIBUIÇÃO": [{ diaSemana: 2, hora: "13:00" }, { diaSemana: 2, hora: "17:25" }],
        "LÍNGUA INGLESA": [{ diaSemana: 2, hora: "13:50" }],
        "ELABORAÇÃO DE PROJETOS E INICIAÇÃO CIENTÍFICA": [{ diaSemana: 2, hora: "15:45" }, { diaSemana: 3, hora: "13:00" }, { diaSemana: 3, hora: "13:50" }, { diaSemana: 3, hora: "17:25" }],
        "EDUCAÇÃO FÍSICA": [{ diaSemana: 2, hora: "16:35" }],
        "MATEMÁTICA": [{ diaSemana: 3, hora: "14:40" }, { diaSemana: 4, hora: "16:35" }, { diaSemana: 5, hora: "13:50" }],
        "GESTÃO DE EMPRESAS RURAIS": [{ diaSemana: 3, hora: "15:45" }, { diaSemana: 4, hora: "13:50" }],
        "LÍNGUA PORTUGUESA": [{ diaSemana: 3, hora: "16:35" }, { diaSemana: 4, hora: "14:40" }, { diaSemana: 4, hora: "17:25" }, { diaSemana: 5, hora: "13:00" }, { diaSemana: 5, hora: "15:45" }],
        "PROJETO DE VIDA": [{ diaSemana: 4, hora: "13:00" }],
        "SOCIOLOGIA": [{ diaSemana: 4, hora: "15:45" }],
        "HISTÓRIA": [{ diaSemana: 5, hora: "14:40" }],
        "FÍSICA": [{ diaSemana: 5, hora: "16:35" }, { diaSemana: 5, hora: "17:25" }]
    },
    "92.01/EF.VESP-ANL": {
        "MATEMÁTICA": [{ diaSemana: 1, hora: "13:00" }, { diaSemana: 1, hora: "14:40" }, { diaSemana: 2, hora: "13:50" }, { diaSemana: 2, hora: "15:45" }, { diaSemana: 3, hora: "13:50" }, { diaSemana: 3, hora: "16:35" }],
        "GEOGRAFIA": [{ diaSemana: 1, hora: "13:50" }, { diaSemana: 4, hora: "15:45" }],
        "HISTÓRIA": [{ diaSemana: 1, hora: "15:45" }, { diaSemana: 5, hora: "15:45" }],
        "CIÊNCIAS": [{ diaSemana: 1, hora: "16:35" }, { diaSemana: 3, hora: "13:00" }, { diaSemana: 3, hora: "15:45" }],
        "LÍNGUA PORTUGUESA": [{ diaSemana: 2, hora: "13:00" }, { diaSemana: 2, hora: "16:35" }, { diaSemana: 4, hora: "13:00" }, { diaSemana: 4, hora: "14:40" }, { diaSemana: 5, hora: "13:00" }, { diaSemana: 5, hora: "14:40" }],
        "EDUCAÇÃO FÍSICA": [{ diaSemana: 2, hora: "14:40" }, { diaSemana: 5, hora: "13:50" }],
        "ENSINO RELIGIOSO": [{ diaSemana: 3, hora: "14:40" }],
        "ARTE": [{ diaSemana: 4, hora: "13:50" }],
        "LÍNGUA INGLESA": [{ diaSemana: 4, hora: "16:35" }, { diaSemana: 5, hora: "16:35" }]
    },
    "24.01/EMI.VESP-ANL": {
        "QUÍMICA": [{ diaSemana: 1, hora: "13:00" }],
        "REDES DE COMPUTADORES": [{ diaSemana: 1, hora: "13:50" }, { diaSemana: 2, hora: "14:40" }, { diaSemana: 4, hora: "17:25" }],
        "GEOGRAFIA": [{ diaSemana: 1, hora: "14:40" }],
        "BIOLOGIA": [{ diaSemana: 1, hora: "15:45" }, { diaSemana: 1, hora: "17:25" }],
        "HISTÓRIA": [{ diaSemana: 1, hora: "16:35" }, { diaSemana: 1, hora: "18:15" }],
        "LÓGICA DE PROGRAMAÇÃO I": [{ diaSemana: 2, hora: "13:00" }, { diaSemana: 2, hora: "17:25" }],
        "EDUCAÇÃO FÍSICA": [{ diaSemana: 2, hora: "13:50" }],
        "LÍNGUA INGLESA": [{ diaSemana: 2, hora: "15:45" }],
        "MONTAGEM E MANUTENÇÃO DE COMPUTADORES.": [{ diaSemana: 2, hora: "16:35" }, { diaSemana: 4, hora: "13:50" }],
        "LÍNGUA PORTUGUESA E SUAS LITERATURAS": [{ diaSemana: 3, hora: "13:00" }, { diaSemana: 3, hora: "14:40" }, { diaSemana: 3, hora: "17:25" }, { diaSemana: 4, hora: "13:00" }, { diaSemana: 5, hora: "14:40" }],
        "MATEMÁTICA": [{ diaSemana: 3, hora: "13:50" }, { diaSemana: 3, hora: "15:45" }, { diaSemana: 3, hora: "18:15" }, { diaSemana: 5, hora: "15:45" }],
        "FÍSICA": [{ diaSemana: 3, hora: "16:35" }],
        "SOCIOLOGIA": [{ diaSemana: 4, hora: "14:40" }],
        "INFORMÁTICA BÁSICA APLICADA": [{ diaSemana: 4, hora: "15:45" }, { diaSemana: 4, hora: "18:15" }],
        "FILOSOFIA": [{ diaSemana: 4, hora: "16:35" }],
        "ARTE": [{ diaSemana: 5, hora: "13:00" }],
        "SISTEMAS OPERACIONAIS": [{ diaSemana: 5, hora: "13:50" }, { diaSemana: 5, hora: "17:25" }],
        "INTRODUÇÃO À ALGORITIMOS": [{ diaSemana: 5, hora: "16:35" }, { diaSemana: 5, hora: "18:15" }]
    },
    "14.01/EMI.VESP-ANL": {
        "ARTE": [{ diaSemana: 1, hora: "13:00" }],
        "GESTÃO DE NEGÓCIOS E EMPREENDEDORISMO": [{ diaSemana: 1, hora: "13:50" }, { diaSemana: 1, hora: "17:25" }],
        "QUÍMICA": [{ diaSemana: 1, hora: "14:40" }, { diaSemana: 1, hora: "18:15" }],
        "MATEMÁTICA": [{ diaSemana: 1, hora: "15:45" }, { diaSemana: 1, hora: "16:35" }, { diaSemana: 2, hora: "16:35" }, { diaSemana: 2, hora: "17:25" }],
        "INFORMÁTICA BÁSICA APLICADA": [{ diaSemana: 2, hora: "13:00" }, { diaSemana: 5, hora: "15:45" }],
        "ARQUITETURA E ORGANIZAÇÃO DE COMPUTADORES": [{ diaSemana: 2, hora: "13:50" }, { diaSemana: 4, hora: "14:40" }],
        "LÍNGUA INGLESA": [{ diaSemana: 2, hora: "14:40" }],
        "EDUCAÇÃO FÍSICA": [{ diaSemana: 2, hora: "15:45" }],
        "FÍSICA": [{ diaSemana: 3, hora: "13:00" }],
        "SOCIOLOGIA": [{ diaSemana: 3, hora: "13:50" }],
        "BIOLOGIA": [{ diaSemana: 3, hora: "14:40" }],
        "LÍNGUA PORTUGUESA E SUAS LITERATURAS": [{ diaSemana: 3, hora: "15:45" }, { diaSemana: 3, hora: "17:25" }, { diaSemana: 4, hora: "13:50" }, { diaSemana: 4, hora: "15:45" }, { diaSemana: 5, hora: "13:50" }],
        "GEOGRAFIA": [{ diaSemana: 3, hora: "16:35" }],
        "LINGUAGEM PARA DESENVOLVIMENTO WEB I": [{ diaSemana: 4, hora: "13:00" }, { diaSemana: 4, hora: "17:25" }],
        "INTRODUÇÃO A REDES DE COMPUTADORES": [{ diaSemana: 4, hora: "16:35" }, { diaSemana: 4, hora: "18:15" }],
        "FILOSOFIA": [{ diaSemana: 5, hora: "13:00" }],
        "INTRODUÇÃO À ALGORITIMOS": [{ diaSemana: 5, hora: "14:40" }, { diaSemana: 5, hora: "17:25" }],
        "HISTÓRIA": [{ diaSemana: 5, hora: "16:35" }, { diaSemana: 5, hora: "18:15" }]
    }
};