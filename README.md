# 💈 Projeto Barbeweb
Repositório destinado ao projeto do sistema **Barbeweb** da disciplina de **Desenvolvimento Web I** do curso de **ADS**.

🌐 **Link do site:** [barbeweb-app.vercel.app](https://barbeweb-app.vercel.app/)

## 📝 Resumo do Projeto
O projeto consiste no desenvolvimento de um protótipo de aplicativo para uma barbearia local, voltado tanto para os clientes quanto para a administração do estabelecimento. O aplicativo tem como objetivo facilitar o processo de agendamento de serviços, permitindo que os clientes consultem os serviços disponíveis, os preços e os horários disponíveis. Além disso, o sistema busca melhorar a organização da agenda da barbearia e proporcionar maior praticidade no atendimento. A proposta foi desenvolvida pensando na modernização de pequenos negócios locais, utilizando a tecnologia como ferramenta para melhorar a experiência dos clientes e otimizar a gestão dos agendamentos.

---

## ▶️ Como executar o projeto

### Requisitos

Tenha o [Node.js](https://nodejs.org/) 20.9 ou superior e o npm instalados.

### Passos

1. Clone o repositório e entre na pasta do projeto:

   ```bash
   git clone https://github.com/Thalessantos7/projeto-desenvolvimento-web.git
   cd projeto-desenvolvimento-web
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Crie o arquivo `.env` a partir do `.env.example` e configure `DATABASE_URL` e `DIRECT_URL` com as URLs de um banco PostgreSQL **de desenvolvimento**. No PowerShell, copie o exemplo com:

   ```powershell
   Copy-Item .env.example .env
   ```

   Não use as credenciais do banco de produção para testes locais.

4. Aplique as migrations e gere o cliente Prisma:

   ```bash
   npm run db:deploy
   npm run prisma:generate
   ```

5. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

6. Abra [http://localhost:3000](http://localhost:3000) no navegador.

Para verificar o código com ESLint, execute `npm run lint`.

---

## 💻 Tecnologias Utilizadas

O frontend do Barbeweb está sendo desenvolvido com foco em um ecossistema moderno e componentizado, garantindo uma interface responsiva e fiel ao protótipo. As principais tecnologias incluem:

* 🚀 **Next.js**: Framework React responsável pela estruturação do projeto e sistema de rotas.
* 📘 **TypeScript**: Superset de JavaScript que adiciona tipagem estática, garantindo maior segurança e previsibilidade no código.
* 💨 **Tailwind CSS**: Framework CSS utilitário utilizado para a estilização rápida e construção do layout visual de forma responsiva.
* ✨ **Lucide React**: Biblioteca de ícones limpos e consistentes, aplicados nos inputs e elementos interativos dos formulários.
* 🎨 **Figma**: Ferramenta de design utilizada pela equipe para a criação do protótipo de alta fidelidade e planejamento da UI/UX.

---

## ✂️ Funcionalidades do Projeto

* Tela de login e seleção de perfil para clientes e profissionais.
* Formulários de cadastro para clientes e profissionais.
* Consulta dos horários disponíveis da barbearia.
* Tela de agendamento com escolha de serviço, exibição do preço e confirmação visual.

## 🧪 Como testar os endpoints

Os endpoints podem ser testados pelo Postman. Importe a coleção `postman/BarbeWeb.postman_collection.json` e configure a variável `baseUrl` como `http://localhost:3000`. Os exemplos da coleção usam alguns IDs fixos; substitua-os pelos IDs retornados pelas suas requisições.

> **Use somente um banco local ou de teste.** Os endpoints de escrita ainda não exigem autenticação e alteram os dados do banco configurado no `.env`. Não aponte o Postman nem o servidor local para o banco de produção.

### Preparar dados de teste

Não há endpoint para criar usuários. Crie dois usuários de teste diretamente no seu banco local/de teste (por exemplo, pelo Supabase SQL Editor do projeto de teste ou pelo pgAdmin) e guarde os `id_usuario` retornados:

```sql
INSERT INTO usuario (nome, email, senha_hash, cpf, tipo_usuario)
VALUES (
  'Cliente de teste',
  'cliente.api@example.test',
  'hash-nao-utilizado-pela-api',
  '000.000.000-01',
  'CLIENTE'
)
RETURNING id_usuario;

INSERT INTO usuario (nome, email, senha_hash, cpf, tipo_usuario)
VALUES (
  'Profissional de teste',
  'profissional.api@example.test',
  'hash-nao-utilizado-pela-api',
  '000.000.000-02',
  'PROFISSIONAL'
)
RETURNING id_usuario;
```

O campo `senha_hash` é obrigatório no banco, mas a API atual não implementa login/autenticação; os valores acima são apenas marcadores para um banco descartável de testes. Não use esses registros em produção.

### Usuários

| Método | Endpoint | O que testar |
| --- | --- | --- |
| `GET` | `/api/usuario/:id` | Busque um usuário pelo `id_usuario`. A resposta contém dados públicos do perfil, sem `senha_hash` ou CPF. |

Não existe endpoint de criação, atualização ou exclusão de usuários. Para este teste, use os registros preparados acima. Um ID inválido deve retornar `400`; um ID inexistente, `404`.

### Profissionais

Use o `id_usuario` do usuário de teste com tipo `PROFISSIONAL`.

| Método | Endpoint | O que testar |
| --- | --- | --- |
| `GET` | `/api/profissionais` | Lista profissionais. |
| `POST` | `/api/profissionais` | Cria o vínculo de um usuário com um perfil profissional. |
| `GET` | `/api/profissionais/:id` | Busca pelo `id_profissional` retornado na criação. |
| `PUT` | `/api/profissionais/:id` | Substitui os dados do profissional. |
| `PATCH` | `/api/profissionais/:id` | Atualiza somente os campos enviados. |
| `DELETE` | `/api/profissionais/:id` | Exclui o profissional, se não houver agendamentos vinculados. |

Exemplo de `POST`:

```json
{
  "idUsuario": 2,
  "nomeProfissional": "Profissional de teste",
  "especialidade": "Barbeiro"
}
```

No `PUT`, envie `idUsuario`, `nomeProfissional`, `especialidade` e `ativo`. Para testar o `PATCH`, envie, por exemplo, `{ "especialidade": "Cabeleireiro" }`.

### Serviços

| Método | Endpoint | O que testar |
| --- | --- | --- |
| `GET` | `/api/servicos` | Lista todos os serviços. |
| `POST` | `/api/servicos` | Cria um serviço. |
| `POST` | `/api/servicos/lote` | Cria uma lista de até 100 serviços. |
| `GET` | `/api/servicos/ativos` | Lista somente serviços ativos. |
| `GET` | `/api/servicos/:id` | Busca pelo `id_servico`; a resposta serializa esse ID como texto. |
| `PATCH` | `/api/servicos/:id` | Atualiza parcialmente nome, descrição, preço, duração ou estado ativo. |
| `PATCH` | `/api/servicos/:id/status` | Atualiza somente `ativo` (`true` ou `false`). |
| `DELETE` | `/api/servicos/:id` | Exclui o serviço, se não houver agendamentos vinculados. |

Exemplo de `POST`:

```json
{
  "nome": "Corte de teste",
  "descricao": "Serviço criado para testar a API",
  "preco": 35,
  "duracao_minutos": 30,
  "ativo": true
}
```

Para o cadastro em lote, envie um array de objetos com a mesma estrutura. Guarde o `id_servico` retornado; ele pode ser enviado como string no cadastro de agendamento.

### Agendamentos

| Método | Endpoint | O que testar |
| --- | --- | --- |
| `GET` | `/api/agendamentos` | Lista agendamentos; aceita filtros `status`, `id_profissional`, `id_cliente` e `inicio`. |
| `POST` | `/api/agendamentos` | Cria um agendamento. |
| `GET` | `/api/agendamentos/:id` | Busca pelo `id_agendamento` retornado na criação. |
| `PATCH` | `/api/agendamentos/:id` | Atualiza parcialmente os dados do agendamento. |
| `PATCH` | `/api/agendamentos/:id/status` | Atualiza somente o status. |
| `DELETE` | `/api/agendamentos/:id` | Exclui o agendamento. |

Exemplo de `POST` (substitua os IDs pelos registros criados no seu banco de teste):

```json
{
  "id_cliente": 1,
  "id_profissional": 1,
  "id_servico": "1",
  "inicio": "2030-01-15T14:00:00-03:00",
  "fim": "2030-01-15T14:30:00-03:00",
  "status": "PENDENTE",
  "valor_cobrado": 35
}
```

As datas devem ser ISO 8601 com fuso horário. Os status aceitos são `PENDENTE`, `CONFIRMADO`, `EM_ANDAMENTO`, `CONCLUIDO`, `CANCELADO` e `NAO_COMPARECEU`. Teste a regra de conflito criando dois agendamentos ativos sobrepostos para o mesmo profissional: o segundo deve retornar `409 Conflict`. Horários adjacentes são permitidos. Use `GET /api/agendamentos?status=PENDENTE&id_profissional=1` para testar filtros.

Exclua primeiro os agendamentos de teste; as chaves estrangeiras impedem excluir usuários, profissionais ou serviços que ainda estejam referenciados.

### Respostas úteis durante os testes

* `200`: consulta ou atualização concluída.
* `201`: registro criado.
* `204`: profissional excluído sem corpo de resposta.
* `400`: ID, JSON ou campos inválidos.
* `404`: registro ou relação não encontrada.
* `409`: horário sobreposto ou vínculo duplicado.
* `500`: erro inesperado no servidor ou no banco; confira o terminal do Next.js.

O calendário de horários disponível na interface é uma funcionalidade do frontend; não há atualmente um endpoint de API para horários de funcionamento.

---

### 👥 Equipe
- Carlos Eduardo
- Júlio Henrique
- Otávio Neto
- Romeryto Hanrry
- Thales Santos