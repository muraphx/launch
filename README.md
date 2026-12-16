# `@mzphx/launch`

Free, open-source, zero-dependency CLI for product launch distribution playbooks and anti-slop outreach/X copy linting.

Built for Node.js 20+ (ESM).

---

## English

### Install / Run

```bash
npx @mzphx/launch --help
```

Or link locally:

```bash
npm link
launch --help
```

### Commands

#### `launch init`

Generates `LAUNCH_PLAYBOOK.md` with:
- 3-line zero-slop cold outreach templates (email, DM, 48h follow-up)
- X `0->500` daily reply protocol
- PLG try-yourself hook checklist
- 30-day execution cadence

```bash
launch init \
  --product "Caliper" \
  --audience "B2B SaaS founders" \
  --channel "x"
```

Options:
- `--product` (required): product name
- `--audience` (required): target audience
- `--channel` (`x` | `email` | `plg`, default: `x`): primary distribution channel
- `--out` (optional): output file path (default: `./LAUNCH_PLAYBOOK.md`)

#### `launch lint <copy.txt>`

Checks copy before sending or posting:
- **AI slop clichés** (EN & PT-BR)
- **Em-dash overuse** (`> 1` `—`)
- **Pitch in first line** (flags self-intros and product pitches; line 1 must state concrete friction)
- **X 280-char limit** (every `http://` or `https://` URL counts as **23 chars**, matching X/t.co)

```bash
launch lint draft.txt
launch lint draft.txt --json
```

Exit code `0` on pass, `1` on errors.

### Test

```bash
npm test
```

---

## Português (BR)

CLI open-source sem dependências externas para gerar playbooks de distribuição e validar copy de outbound/X contra clichês de IA e limite de 280 caracteres.

### Comandos

#### `launch init`

Gera `LAUNCH_PLAYBOOK.md` com:
- Templates de cold outreach em 3 linhas sem clichê (e-mail, DM e follow-up)
- Protocolo diário de replies no X (`0->500`)
- Checklist de hook PLG *try-yourself*
- Cadência de execução de 30 dias

```bash
launch init \
  --product "Caliper" \
  --audience "founders de micro-SaaS BR" \
  --channel "x"
```

#### `launch lint <copy.txt>`

Valida texto antes de enviar ou postar:
- **Clichês de IA** (PT-BR e EN, ex.: *"no cenário atual"*, *"desbloqueie"*, *"não é sobre X, é sobre Y"*)
- **Excesso de travessão (`—`)** (máximo 1)
- **Pitch na primeira linha** (exige começar pela fricção ou observação concreta)
- **Limite de 280 caracteres do X** (cada URL `http(s)://...` conta exatamente **23 caracteres**)

```bash
launch lint rascunho.txt
launch lint rascunho.txt --json
```

Retorna código `0` se aprovado e `1` se houver falhas.

### Testes

```bash
npm test
```
