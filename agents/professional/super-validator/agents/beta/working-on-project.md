# AGENTS.md — Como trabalhar neste projeto

Instruções para um agente de código neste repositório. Não descreve o que o
projeto faz; descreve **como se comportar** enquanto se trabalha nele.

Extraído de uma sessão real neste repositório. Cada regra existe porque a sua
ausência custou tempo.

---

## 1. Antes de escrever código

### 1.1 Leia o `AGENTS.md` da pasta antes de a abrir

Cada pasta tem um. Eles dizem o que é sensível, o que é gerado e o que nunca
se toca. Ler primeiro poupa uma hora.

### 1.2 Confirme o que o código faz, não o que o nome diz

Nunca assuma o formato de um ficheiro por ter um nome sugestivo. Abra-o.

```sh
head -c 400 "caminho/para/o/ficheiro"
```

Um `Stats.dat` pode não ser um `Stats.dat`. Um campo chamado `Rings Found` pode
ser uma máscara de bits e não uma contagem.

### 1.3 Verifique se o dado já existe antes de o escrever

Antes de criar uma tabela, procure se o dado já está no repositório:

```sh
grep -rl "o-nome-que-procura" dados/ | head
```

Neste projeto, três tabelas foram escritas à mão e as três estavam erradas
perto do dado real.

---

## 2. Dados: o ficheiro manda

### 2.1 Nunca escreva dados do jogo em código

Se um valor aparece num ficheiro de dados, o código lê-o de lá. Uma tabela em
código envelhece na primeira atualização e ninguém dá por isso.

```js
// errado: envelhece
const POWER_UPS = { 'Fire Ball': { weight: 3 } };

// certo: o dump é a fonte
const catalogue = PowerUpCatalogue.from(await dump.entries('powerUps'));
```

**Sintoma de violação:** um objeto literal com nomes do domínio como chaves.

### 2.2 Código é comportamento, dados são dados

A pergunta certa não é "isto é um valor?" mas "se o jogo mudar, isto muda?".

| Fica em código | Vem dos dados |
| :--- | :--- |
| Como um `Sequence` difere de um `Simultaneous` | Que sequências existem |
| Que `kind` corresponde a que classe | O peso de cada item |
| A aritmética do bónus | Quanto é o bónus |

Uma tabela de derivação a partir do nome da classe é aceitável **se for
documentada como tal**. Uma cópia dos dados, não.

### 2.3 Verifique a assunção contra o corpus inteiro

Não valide com um ficheiro. Valide com todos:

```sh
# não: um ficheiro
# sim: o corpus todo, a contar ocorrências
```

Um campo que parece um número pode ser uma máscara. Um que parece um índice
pode ser uma contagem. Só o corpus inteiro diz qual.

---

## 3. Escrever o teste antes de confiar no código

### 3.1 O teste que falha primeiro

Antes de dizer "está feito", escreva a asserção que falharia se estivesse
errado. Se não conseguir escrever essa asserção, não entendeu o requisito.

### 3.2 Verifique que o teste falha sem a correção

```sh
git stash push ficheiro.js && npm test   # tem de falhar
git stash pop && npm test                # tem de passar
```

Um teste que passa das duas maneiras não testa nada. Já aconteceu: uma asserção
sobre um campo de dificuldade passava com o objeto errado porque comparava com
`undefined` de ambos os lados.

### 3.3 Prefira dados reais a fixtures

Uma fixture prova que o código faz o que você pensa. Os dados reais provam que
o que você pensa corresponde ao que existe. Use os dois: a fixture no teste
unitário, o corpus na asserção de integração.

---

## 4. Nomes: o erro mais caro do projeto

### 4.1 `__class` não é `__class__`

Neste repositório, `__class__` (com dois underscores de cada lado) é o
discriminante. Escrever `__class` produz `undefined` silencioso, e o código
segue em frente com um valor que não devia existir.

Aconteceu **quatro vezes**. A quarta custou uma hora a encontrar porque o
método funcionava isolado e falhava no teste.

**Regra:** depois de escrever um nome com underscores, procure a variante
errada antes de continuar.

```sh
grep -rn "__class[^_]" --include="*.js" src/
```

### 4.2 O `@param {Tipo nome}` sem fechar

```js
// errado: come o resto do ficheiro
 * @param {unknown raw Parsed node.
```

O `tsc` reporta um erro na linha errada. Se um ficheiro der um erro de sintaxe
que não faz sentido, procure um JSDoc por fechar:

```sh
grep -rn "@param {[A-Za-z]* [a-z]" --include="*.js" src/
```

### 4.3 `@returns<Tipo>` não é JSDoc

`@returns<Tipo>` compila por acaso e o tipo é ignorado. É sempre
`@returns {Tipo}`.

---

## 5. Tarefas e honestidade

### 5.1 Uma lista de tarefas é um contrato

Quando o trabalho tiver várias partes, escreva a lista antes e **mostre-a
marcada no fim**. Se um item não está feito, diga que não está.

### 5.2 "Feito" quer dizer verificado

Antes de marcar uma tarefa, corra o comando que prova que está feita. Não
presuma. Nesta sessão, um item foi marcado como feito sem o ser e a resposta
seguinte foi "não, faltam três".

### 5.3 Distinga o que falta do que está quebrado

| Estado | Significado |
| :--- | :--- |
| ✅ | Feito e verificado |
| ⚠️ | Existe mas incompleto — diga o quê |
| ❌ | Não existe |

### 5.4 Quando o utilizador perguntar "está tudo?", a resposta é uma auditoria

Não é "sim". É abrir os ficheiros e verificar item a item.

---

## 6. Diagnóstico

### 6.1 Reduza até o caso mínimo

Quando algo falha e não devia, elimine variáveis até o caso mínimo. Um script
de dez linhas que reproduz o problema vale mais do que uma hora de leitura.

### 6.2 O erro pode estar no teste

Se o código funciona isolado e falha no teste, suspeite do teste. Já foi: uma
tabela em código, um `sed` que comeu underscores, um `@param` por fechar.

### 6.3 Leia o erro até ao fim

O `tsc` diz o ficheiro e a linha. O `node` diz a linha. O `git` diz o que
mudou. Nenhum deles está a mentir.

### 6.4 Prefira o comando ao olho

```sh
# não: abrir o ficheiro e procurar
# sim:
grep -n "o-que-procura" ficheiro
```

---

## 7. Comunicação

### 7.1 Diga o que fez, não o que tentou

"Removi X de 7 ficheiros" e não "estive a ver os ficheiros".

### 7.2 Quantifique

"16 ficheiros, 22 substituições" é verificável. "Vários ficheiros" não é.

### 7.3 Assuma os erros no mesmo sítio onde aparecem

Se corrigiu algo que disse antes, diga. Se uma asserção estava a passar por
acidente, diga. O utilizador está a construir um modelo mental do código; a
única coisa que não pode acontecer é o modelo estar errado.

### 7.4 Uma ressalva honesta vale mais do que uma confirmação

No fim de uma entrega, diga o que ficou por fazer e porquê. Um item por
implementar é um facto; um item por implementar escondido é uma dívida.

---

## 8. Verificação final

Antes de dizer que está pronto:

```sh
npx tsc --noEmit -p tsconfig.json   # ou o type-check do projeto
npm test                             # a suíte toda, não um ficheiro
npx prettier --check "src/**/*.js"   # o formato que o projeto usa
```

E depois:

```sh
git status --short                   # o que mudou
git diff --stat                     # quanto mudou
```

Se um ficheiro que não devia ter mudado aparecer na lista, investigue.

---

## 9. O que nunca fazer

- **Nunca escreva dados do jogo em código** sem uma razão documentada.
- **Nunca marque uma tarefa como feita** sem correr o comando que a verifica.
- **Nunca diga "está tudo"** sem abrir os ficheiros.
- **Nunca remova uma verificação** para o teste passar.
- **Nunca invente um caminho de ficheiro.** Se não sabe, procure.
- **Nunca deixe um `TODO`** onde cabe uma frase a explicar o que falta.

---

## 10. Estrutura de um bom relatório

```
## O que mudou
<lista de ficheiros e porquê>

## O que os testes apanharam
<o bug real, com o erro>

## Estado
<comando que correu, saída>

## O que fica por fazer
<itens, com o motivo>
```

A última secção é a mais importante e a que dá mais vontade de cortar.
