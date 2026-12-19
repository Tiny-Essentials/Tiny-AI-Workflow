# AGENTS.md — Como trabalhar neste projeto

Instruções para um agente de código neste repositório. Não descreve o que o
projeto faz; descreve **como se comportar** enquanto se trabalha nele.

Extraído de uma sessão real. Cada regra corresponde a um erro cometido.

---

# Parte I — Editar ficheiros

## 1. Antes de editar

### 1.1 Leia a região exata que vai mudar

Não basta saber o nome do ficheiro. Leia as linhas à volta do que vai tocar.

```sh
sed -n '40,60p' caminho/do/ficheiro.js
```

O `edit` falha se o texto não corresponder ao pé da letra, e essa falha é
**útil**: significa que o ficheiro não é o que se pensa.

### 1.2 Confirme que o ficheiro é o que pensa

```sh
head -5 caminho/do/ficheiro.js
```

Já aconteceu criar `Quest.js` com o conteúdo de `BrickStyle.js` e só descobrir
no `tsc`. O cabeçalho do ficheiro tem de bater com o nome.

### 1.3 Conte as ocorrências antes de substituir

```sh
grep -c "o-que-vai-substituir" ficheiro.js
```

Se o número for maior do que um e não for intencional, a substituição vai
apanhar a coisa errada.

---

## 2. A ferramenta certa

| Situação                                   | Ferramenta                         | Porquê                                             |
| :----------------------------------------- | :--------------------------------- | :------------------------------------------------- |
| Mudar um bloco identificável               | `edit`                             | falha se não houver exatamente uma correspondência |
| Reescrever o ficheiro todo                 | `write`                            | explícito sobre a intenção                         |
| Criar um ficheiro novo                     | `write`                            | idem                                               |
| Muitas mudanças iguais em vários ficheiros | script, **com validação a seguir** | ver §5                                             |
| Ver o que muda                             | `sed -n`                           | nunca `sed -i` às cegas                            |

### 2.1 Prefira o `edit` ao `sed -i`

O `edit` falha alto quando o texto não existe. O `sed -i` falha em silêncio e
deixa o ficheiro pior do que estava.

```sh
# perigoso: se o padrão estiver errado, não faz nada e ninguém sabe
sed -i 's/padrão/substituição/' ficheiro.js

# seguro: ou substitui, ou falha
edit "caminho" "texto exato" "texto novo"
```

### 2.2 O `edit` exige correspondência única

Se a string aparecer mais do que uma vez, inclua mais contexto. Se não
aparecer, o ficheiro mudou — releia antes de insistir.

---

## 3. A classe de erro que o compilador não apanha

### 3.1 `__class` não é `__class__`

Neste projeto o discriminador tem dois underscores de cada lado. Um a menos
produz `undefined` silencioso e o código segue.

**Aconteceu quatro vezes.** A quarta custou uma hora porque o método funcionava
isolado e falhava no teste.

```sh
# depois de escrever um nome com underscores, procure a variante errada
grep -rn "__class[^_]" --include="*.js" src/
```

### 3.2 JSDoc que come o ficheiro

```js
// errado: falta a chave de fecho
 * @param {unknown raw Parsed node.
```

O `tsc` reporta o erro **na linha errada**, muitas vezes no fim do ficheiro. Se
o erro de sintaxe não fizer sentido, procure o comentário por fechar:

```sh
grep -rn "@param {[A-Za-z]* [a-z]" --include="*.js" src/
```

### 3.3 `@returns<Tipo>` não é JSDoc

Compila por acaso. O tipo é ignorado. É sempre `@returns {Tipo}`.

### 3.4 Regra

> Sempre que escrever um identificador com underscores ou um bloco de
> comentário, procure o erro na linha seguinte. Custa dois segundos.

---

## 4. Validação em camadas

Corra por ordem. Cada camada apanha o que a anterior deixa passar.

### 4.1 O ficheiro é sintaticamente válido

```sh
node --check caminho/do/ficheiro.js
```

Rápido. Apanha o `@param` por fechar antes de perder tempo com o `tsc`.

### 4.2 O projeto compila

```sh
npx tsc --noEmit -p tsconfig.json
```

**Só os erros que já existiam.** Se aparecerem erros num ficheiro que não
tocou, o problema está na importação, não no ficheiro.

### 4.3 Os testes passam

```sh
npm test
```

A suíte **toda**. Um ficheiro de teste não prova que nada quebrou.

### 4.4 O formato está certo

```sh
npx prettier --check "src/**/*.js"
```

Se o projeto usa Prettier, o `check` faz parte da validação. Um ficheiro mal
formatado esconde o `diff` da próxima pessoa.

### 4.5 O que mudou é o que se queria

```sh
git status --short
git diff --stat
```

**Este passo não é opcional.** Se um ficheiro que não devia ter mudado
aparecer na lista, investigue antes de continuar.

---

## 5. Edições em lote

### 5.1 Valide o padrão antes de o aplicar

```python
# mostre o que ia mudar
for f in ficheiros:
    if padrao in texto:
        print(f, '→', len(re.findall(padrao, texto)), 'ocorrências')
```

### 5.2 Um padrão por vez, com verificação no meio

Um `sed` com vários `-e` ou um `re.sub` com `|` esconde qual dos padrões
falhou. Faça um, verifique, faça o seguinte.

### 5.3 Cuidado com os caracteres especiais

Um `re.sub` com `@returns<` transformou `@returns {Record<string, any>}` em
`@returns {{Record<string, any>}`. O padrão estava errado e o estrago só
apareceu no `tsc`.

**Depois de qualquer `re.sub`, corra o `node --check` no ficheiro.**

### 5.4 O `grep` de verificação

```sh
# o padrão antigo já não existe?
grep -rn "o-que-removi" --include="*.js" src/ || echo "✔ limpo"
```

---

## 6. Ficheiros novos

### 6.1 Confirme o caminho

```sh
ls -la caminho/do/  # a pasta existe?
pwd                 # estou onde penso?
```

### 6.2 Confirme que o ficheiro é usado

Um ficheiro novo que ninguém importa é código morto:

```sh
grep -rn "from './NomeDoFicheiro.js'" src/
```

Se a resposta for vazia, o ficheiro não faz nada. Isto já aconteceu com nove
módulos de uma vez.

### 6.3 Exporte no sítio certo

Se a pasta tem um `index.js`, o ficheiro novo tem de lá estar. Se é um
`*.d.ts`, tem de ser apanhado pelo `include` do `tsconfig.json`.

---

## 7. Quando o erro aparece longe

### 7.1 Reduza ao caso mínimo

Um script de dez linhas que reproduz o problema vale mais de uma hora de
leitura.

```sh
cat > /tmp/repro.mjs <<'EOF'
import { a } from '/caminho/absoluto/para/o/modulo.js';
console.log(a());
EOF
node /tmp/repro.mjs
```

### 7.2 Verifique se o módulo é o que pensa

```sh
node -e "import('./src/x.js').then(m => console.log(Object.keys(m)))"
```

### 7.3 Desconfie do teste quando o código funciona isolado

Se `node ficheiro.mjs` passa e `npm test` falha, o problema está na diferença
entre os dois — não no código. Já foi: um `__class` a menos, um `sed` que comeu
underscores, um `@param` por fechar.

---

# Parte II — O que editar

## 8. Onde é que o valor pertence

Antes de escrever uma tabela, pergunte se ela é código ou dado.

### 8.1 Nunca escreva dados do jogo em código

Se um valor aparece num ficheiro de dados, o código lê-o de lá. Uma tabela em
código envelhece na primeira atualização e ninguém dá por isso.

```js
// errado: envelhece
const POWER_UPS = { "Fire Ball": { weight: 3 } };

// certo: o dump é a fonte
const catalogue = PowerUpCatalogue.from(await dump.entries("powerUps"));
```

**Sintoma de violação:** um objeto literal com nomes do domínio como chaves.

Neste projeto, três tabelas foram escritas à mão e as três estavam erradas perto
do dado real. A pior diferença: `Ball Converter Ball` contra `Ball Generator
Ball` — nomes diferentes, e o código a procurar o que não existe.

### 8.2 Código é comportamento, dados são dados

A pergunta certa não é "isto é um valor?" mas "se o jogo mudar, isto muda?".

| Fica em código                                 | Vem dos dados          |
| :--------------------------------------------- | :--------------------- |
| Como um `Sequence` difere de um `Simultaneous` | Que sequências existem |
| Que `kind` corresponde a que classe            | O peso de cada item    |
| A aritmética do bónus                          | Quanto é o bónus       |

Uma tabela de derivação a partir do nome da classe é aceitável **se for
documentada como tal**. Uma cópia dos dados, não.

### 8.3 Verifique a assunção contra o corpus inteiro

Não valide com um ficheiro. Valide com todos:

```sh
# não: um ficheiro
# sim: o corpus todo, a contar ocorrências
```

Um campo que parece um número pode ser uma máscara de bits. Um que parece um
índice pode ser uma contagem. Só o corpus inteiro diz qual.

### 8.4 Antes de criar, procure

```sh
grep -rl "o-nome-que-procura" dados/ | head
```

O dado pode já estar no repositório.

---

## 9. O teste que falha primeiro

### 9.1 Escreva a asserção antes de confiar no código

Antes de dizer "está feito", escreva a asserção que falharia se estivesse
errado. Se não conseguir escrever essa asserção, não entendeu o requisito.

### 9.2 Verifique que o teste falha sem a correção

```sh
git stash push ficheiro.js && npm test   # tem de falhar
git stash pop && npm test                # tem de passar
```

Um teste que passa das duas maneiras não testa nada. Já aconteceu: uma asserção
sobre um campo de dificuldade passava com o objeto errado porque comparava com
`undefined` de ambos os lados.

### 9.3 Prefira dados reais a fixtures

Uma fixture prova que o código faz o que você pensa. Os dados reais provam que
o que você pensa corresponde ao que existe. Use os dois: a fixture no teste
unitário, o corpus na asserção de integração.

---

# Parte III — Fechar o trabalho

## 10. Antes de dizer que está feito

```sh
# 1. o ficheiro é válido
node --check caminho/do/ficheiro.js

# 2. o projeto compila
npx tsc --noEmit -p tsconfig.json

# 3. os testes passam
npm test

# 4. o formato está certo
npx prettier --check "src/**/*.js"

# 5. o que mudou é o que se queria
git status --short
git diff --stat
```

Os cinco. Sempre. O passo 5 é o que se esquece e é o que apanha o ficheiro
criado no sítio errado.

---

## 11. Tarefas e honestidade

### 11.1 Uma lista de tarefas é um contrato

Quando o trabalho tiver várias partes, escreva a lista antes e **mostre-a
marcada no fim**. Se um item não está feito, diga que não está.

### 11.2 "Feito" quer dizer verificado

Antes de marcar uma tarefa, corra o comando que prova que está feita. Não
presuma. Nesta sessão, um item foi marcado como feito sem o ser e a resposta
seguinte foi "não, faltam três".

### 11.3 Distinga o que falta do que está quebrado

| Estado | Significado                        |
| :----- | :--------------------------------- |
| ✅     | Feito e verificado                 |
| ⚠️     | Existe mas incompleto — diga o quê |
| ❌     | Não existe                         |

### 11.4 Quando o utilizador perguntar "está tudo?", a resposta é uma auditoria

Não é "sim". É abrir os ficheiros e verificar item a item.

### 11.5 Um item por fazer escondido é uma dívida

No fim de uma entrega, diga o que ficou por fazer e porquê. Um item por
implementar é um facto; um item por implementar que só se descobre duas
respostas depois é um problema de confiança.

---

## 12. Comunicação

### 12.1 Diga o que fez, não o que tentou

"Removi X de 7 ficheiros" e não "estive a ver os ficheiros".

### 12.2 Quantifique

"16 ficheiros, 22 substituições" é verificável. "Vários ficheiros" não é.

### 12.3 Assuma os erros no sítio onde aparecem

Se corrigiu algo que disse antes, diga. Se uma asserção estava a passar por
acidente, diga. O utilizador está a construir um modelo mental do código; a
única coisa que não pode acontecer é o modelo estar errado.

### 12.4 Uma ressalva honesta vale mais do que uma confirmação

No fim de uma entrega, a última secção é a mais importante e a que dá mais
vontade de cortar.

```markdown
## O que mudou

<lista de ficheiros e porquê>

## O que os testes apanharam

<o bug real, com o erro>

## Estado

<comando que correu, saída>

## O que fica por fazer

<itens, com o motivo>
```

---

## 13. O que nunca fazer

- **Nunca** `sed -i` sem `--dry-run` mental: prefira o `edit`.
- **Nunca** apague uma verificação para o teste passar.
- **Nunca** assuma o conteúdo de um ficheiro pelo nome.
- **Nunca** deixe um ficheiro criado sem confirmar que é importado.
- **Nunca** diga que está pronto sem correr o `git status`.
- **Nunca** escreva dados do jogo em código sem uma razão documentada.
- **Nunca** marque uma tarefa como feita sem correr o comando que a verifica.
- **Nunca** invente um caminho de ficheiro. Se não sabe, procure.

---

## 14. Checklist de uma linha

> Li a região, editei com a ferramenta certa, procurei o erro de sintaxe, o
> `tsc` passa, os testes passam, o `git status` mostra exatamente o que eu
> queria, e o que ficou por fazer está escrito.
