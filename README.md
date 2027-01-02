<p align="center">
  <img src="public/img/logo.jpg" alt="Brasão Ministérios de Música — Paróquia Nossa Senhora das Dores" width="160" />
</p>

<h1 align="center">Ministérios de Música — Paróquia Nossa Senhora das Dores</h1>

<p align="center">
  <strong>Além das Notas</strong> — Plataforma web para organização do repertório mensal de cantores e tocadores, com controle administrativo protegido por JWT.
</p>

---

## Sobre o projeto

Plataforma full-stack leve desenvolvida para centralizar as músicas de cada mês com momento litúrgico, tom, orientações, letra completa e vídeo de referência no YouTube.

O acesso é dividido em dois perfis:

* **Membros e visitantes (acesso público, sem login):** visualizam o repertório filtrado por mês, abrem letras e vídeos em modal e enviam sugestões (gerais ou vinculadas a uma música específica). Não têm permissão para criar, editar ou excluir conteúdos.
* **Administrador (`/admin`, autenticado via JWT):** publica, edita e remove músicas do repertório e gerencia o status das sugestões recebidas (`pendente`, `lida` ou `aprovada`).

## Tecnologias

* **Back-end:** Node.js, TypeScript, Express (arquitetura MVC)
* **Banco de dados:** PostgreSQL (`pg`)
* **Autenticação e segurança:** JWT (`jsonwebtoken`), hash de senha com `bcryptjs`, variáveis de ambiente com `dotenv`, consultas SQL parametrizadas e escape de HTML no front-end (`escapeHtml`)
* **Front-end:** HTML5, CSS3 e JavaScript puro

## Estrutura do projeto

```text
ministerio-musica/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── public/
│   ├── index.html          # Página pública (somente leitura + envio de sugestões)
│   ├── admin.html          # Login e painel administrativo
│   ├── css/
│   │   └── style.css       # Identidade visual azul-marinho e dourado
│   ├── js/
│   │   ├── app.js          # Lógica da área pública
│   │   └── admin.js        # Lógica do painel ADM
│   └── img/
│       ├── logo.jpg        # Brasão do ministério
│       └── banner.jpg      # Banner "Além das Notas"
└── src/
    ├── server.ts           # Entrada da aplicação Express
    ├── database.ts         # Conexão PostgreSQL, schema e seed inicial
    ├── middlewares/
    │   └── authMiddleware.ts
    ├── models/
    │   ├── userModel.ts
    │   ├── songModel.ts
    │   └── suggestionModel.ts
    ├── controllers/
    │   ├── authController.ts
    │   ├── songController.ts
    │   └── suggestionController.ts
    └── routes/
        ├── authRoutes.ts
        ├── songRoutes.ts
        └── suggestionRoutes.ts
```

## Rotas da API

| Rota | Método | Descrição | Acesso |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Valida credenciais e retorna o token JWT (`12h`) | Público |
| `/api/auth/me` | `GET` | Valida a sessão ativa do administrador | Somente ADM |
| `/api/songs/months` | `GET` | Lista os meses disponíveis no repertório | Público |
| `/api/songs` | `GET` | Lista músicas (aceita filtro `?month=AAAA-MM`) | Público |
| `/api/songs/:id` | `GET` | Busca uma música específica por ID | Público |
| `/api/songs` | `POST` | Cadastra nova música | Somente ADM |
| `/api/songs/:id` | `PUT` | Atualiza uma música existente | Somente ADM |
| `/api/songs/:id` | `DELETE` | Remove uma música | Somente ADM |
| `/api/suggestions` | `POST` | Envia sugestão de um membro | Público |
| `/api/suggestions` | `GET` | Lista todas as sugestões recebidas | Somente ADM |
| `/api/suggestions/:id` | `PATCH` | Atualiza status (`pendente`, `lida`, `aprovada`) | Somente ADM |
| `/api/suggestions/:id` | `DELETE` | Remove uma sugestão | Somente ADM |

## Como executar localmente

### 1. Clone o repositório e instale as dependências

```bash
git clone [https://github.com/samu3l-mnzs/ministerio-musica.git](https://github.com/samu3l-mnzs/ministerio-musica.git)
cd ministerio-musica
npm install
```

*(Caso o repositório esteja privado, use o endereço SSH: `git@github.com:samu3l-mnzs/ministerio-musica.git`.)*

### 2. Configure as variáveis de ambiente

Copie `.env.example` para `.env`:

```bash
cp .env.example .env
```

Gere um `JWT_SECRET` forte com Node.js ou OpenSSL:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# ou
openssl rand -hex 64
```

Preencha o `.env`:

```env
PORT=3000
JWT_SECRET=cole_aqui_a_string_gerada
ADMIN_USER=admin
ADMIN_PASSWORD=troque_esta_senha_forte
```

> Informe em `DATABASE_URL` a conexão de um banco PostgreSQL já criado. Na primeira execução, o servidor cria as tabelas e o usuário administrador com a senha de `ADMIN_PASSWORD`. Para trocar a senha, execute `DELETE FROM users;` no banco e reinicie o servidor.
>
> Quem usava a versão com SQLite pode copiar os dados com `npm run build && npm run migrar`.

### 3. Inicie o servidor

**Desenvolvimento (watch mode):**

```bash
npm run dev
```

**Produção:**

```bash
npm run build
npm start
```

### 4. Acesse no navegador

* **Área pública:** `http://localhost:3000`
* **Painel do administrador:** `http://localhost:3000/admin`

## Boas práticas de segurança adotadas

* Permissões validadas no servidor via middleware `requireAdmin` (não apenas na interface).
* Senhas armazenadas como hash com `bcryptjs`.
* `.env`, `data/`, `*.db*`, `dist/` e `node_modules/` ignorados no `.gitignore`.
* Chaves estrangeiras no PostgreSQL (`ON DELETE SET NULL` em `suggestions.song_id` para preservar o histórico caso uma música seja excluída).
* Ao publicar na internet, utilize HTTPS e mantenha `JWT_SECRET` e `ADMIN_PASSWORD` configurados no ambiente.
