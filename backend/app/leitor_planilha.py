import re
from datetime import date, datetime
from decimal import ROUND_HALF_UP, Decimal
from io import BytesIO
from zipfile import BadZipFile

from openpyxl import load_workbook

VERSOES_ACEITAS = (2, 3)

GENEROS = ("masculino", "feminino", "unissex")

TIPOS_PERSONALIZACAO = {
    "BORDADO": "bordado",
    "ESTAMPA": "estampa",
    "SUBLIMAÇÃO": "sublimacao",
}


class PlanilhaInvalida(Exception):
    """O arquivo não é o modelo da Gobato ou não pode ser lido."""


def ler_planilha(conteudo: bytes) -> dict:
    return Leitor(_abrir(conteudo)).ler()


def _abrir(conteudo: bytes):
    try:
        # data_only=True: pega o resultado das fórmulas, e não a fórmula
        planilha = load_workbook(BytesIO(conteudo), data_only=True)
    except (BadZipFile, KeyError, ValueError, OSError) as e:
        raise PlanilhaInvalida(
            "O arquivo não é uma planilha do Excel (.xlsx)."
        ) from e

    nomes = planilha.defined_names

    if "modelo_versao" not in nomes or "ped_itens" not in nomes:
        raise PlanilhaInvalida(
            "Este arquivo não foi feito no modelo de ordem de pedido."
        )

    return planilha


class Leitor:
    def __init__(self, planilha):
        self.planilha = planilha
        self.erros: list[str] = []
        self.avisos: list[str] = []

    def ler(self) -> dict:
        if self._celula("modelo_versao").value not in VERSOES_ACEITAS:
            raise PlanilhaInvalida("A versão do modelo não é aceita pelo sistema.")

        if self._celula("ped_total").value is None:
            raise PlanilhaInvalida(
                "A planilha está sem os valores calculados. "
                "Abra no Excel, salve e envie de novo."
            )

        cliente = self._ler_cliente()
        pedido = self._ler_pedido()
        itens = self._ler_itens()
        self._ler_tamanhos(itens)
        self._ler_personalizacoes(itens)
        parcelas = self._ler_parcelas()
        self._conferir_totais(itens, parcelas)

        return {
            "cliente": cliente,
            "pedido": pedido,
            "itens": list(itens.values()),
            "parcelas": parcelas,
            "erros": self.erros,
            "avisos": self.avisos,
        }

    def _erro(self, mensagem: str) -> None:
        # A mesma célula pode ser lida mais de uma vez: não repete a mensagem
        if mensagem not in self.erros:
            self.erros.append(mensagem)

    # ---------- Partes da planilha ----------

    def _ler_cliente(self) -> dict:
        codigo = self._inteiro(self._celula("ped_cli_codigo"), "Código do cliente")
        cnpj = self._texto(self._celula("ped_cli_cnpj"))

        if cnpj is not None:
            cnpj = re.sub(r"[./\s-]", "", cnpj).upper()

            if not re.fullmatch(r"[A-Z0-9]{12}[0-9]{2}", cnpj):
                self.avisos.append("O CNPJ do cliente não tem um formato válido.")
                cnpj = None

        if codigo is None and cnpj is None:
            self.avisos.append(
                "Cliente sem código e sem CNPJ: será preciso escolher na tela."
            )

        return {
            "codigo": codigo,
            "nome": self._texto(self._celula("ped_cli_nome")),
            "cnpj": cnpj,
        }

    def _ler_pedido(self) -> dict:
        numero_op = self._texto(self._celula("ped_numero"))
        data_pedido = self._data(self._celula("ped_data"), "Data do pedido")
        entrega = self._data(self._celula("ped_entrega"), "Data de entrega")

        if numero_op is None:
            self._erro("Falta o número da O.P.")

        if self._vazia("ped_data"):
            self._erro("Falta a data do pedido.")

        if self._vazia("ped_entrega"):
            self.avisos.append("Falta a data de entrega.")

        if data_pedido and entrega and entrega < data_pedido:
            self.avisos.append("A entrega está antes da data do pedido.")

        return {
            "numero_op": numero_op,
            "numero_orcamento": self._texto(self._celula("ped_orcamento")),
            "data_pedido": data_pedido,
            "entrega_prevista": entrega,
            "contato": self._texto(self._celula("ped_cli_contato")),
            "telefone": self._texto(self._celula("ped_cli_fone")),
            "vendedor": self._texto(self._celula("ped_vendedor")),
            "observacoes": self._texto(self._celula("ped_observacoes")),
        }

    def _ler_itens(self) -> dict[int, dict]:
        itens = {}

        for linha in self._tabela("ped_itens"):
            # Colunas B até L, mais a N (valor unitário). A linha só conta se tiver algo.
            if all(self._texto(celula) is None for celula in (*linha[1:12], linha[13])):
                continue

            numero = self._inteiro(linha[0], f"Linha {linha[0].row}, número do item")

            if numero is None or numero in itens:
                self._erro(
                    f"Linha {linha[0].row} da ordem: número do item vazio ou repetido."
                )
                continue

            onde = f"Item {numero}"
            genero = self._texto(linha[2])

            item = {
                "numero": numero,
                "modelo": self._texto(linha[1]),
                "genero": genero.lower() if genero else None,
                "tecido": self._texto(linha[3]),
                "cor_principal": self._texto(linha[4]),
                "cores_secundarias": self._texto(linha[5]),
                "gola": self._texto(linha[6]),
                "manga": self._texto(linha[7]),
                "aviamentos": self._texto(linha[8]),
                "detalhes": self._texto(linha[9]),
                "tecido_por_peca_milesimos": self._milesimos(
                    linha[10], f"{onde}, tecido por peça"
                ),
                "quantidade": self._inteiro(linha[11], f"{onde}, quantidade"),
                "preco_unit_centavos": self._centavos(
                    linha[13], f"{onde}, valor unitário"
                ),
                "tamanhos": [],
                "personalizacoes": [],
            }

            if item["modelo"] is None:
                self._erro(f"{onde}: falta o modelo.")

            if item["genero"] not in GENEROS:
                self._erro(
                    f"{onde}: o gênero deve ser masculino, feminino ou unissex."
                )

            if self._texto(linha[11]) is None or item["quantidade"] == 0:
                self._erro(f"{onde}: falta a quantidade.")

            if self._texto(linha[13]) is None:
                self._erro(f"{onde}: falta o valor unitário.")

            if item["tecido"] is None:
                self.avisos.append(f"{onde}: falta o tecido.")

            if item["cor_principal"] is None:
                self.avisos.append(f"{onde}: falta a cor principal.")

            itens[numero] = item

        if not itens:
            self._erro("Nenhum item preenchido.")

        return itens

    def _ler_tamanhos(self, itens: dict[int, dict]) -> None:
        titulos = [
            self._texto(celula) for celula in self._tabela("ped_grade_tamanhos")[0]
        ]

        for linha in self._tabela("ped_grade"):
            numero = self._inteiro(linha[0], f"Grade, linha {linha[0].row}")
            tamanhos = []

            # Os tamanhos começam na 5ª coluna, depois de item, modelo, gênero e cor
            for ordem, titulo in enumerate(titulos, start=1):
                quantidade = self._inteiro(
                    linha[ordem + 3],
                    f"Grade, item {numero}, tamanho {titulo or '(sem nome)'}"
                )

                if not quantidade:
                    continue

                if titulo is None:
                    self._erro(
                        f"Grade, item {numero}: há peças em uma coluna sem tamanho."
                    )
                elif titulo in (t["tamanho"] for t in tamanhos):
                    self._erro(f"Grade: o tamanho {titulo} está repetido.")
                else:
                    tamanhos.append({
                        "tamanho": titulo,
                        "ordem": ordem,
                        "quantidade": quantidade,
                    })

            if numero in itens:
                itens[numero]["tamanhos"] = tamanhos
            elif tamanhos:
                self._erro(
                    f"Grade: há peças no item {numero}, que não existe na ordem."
                )

        for numero, item in itens.items():
            soma = sum(t["quantidade"] for t in item["tamanhos"])

            if item["quantidade"] and soma != item["quantidade"]:
                self._erro(
                    f"Item {numero}: a grade tem {soma} peças "
                    f"e o pedido tem {item['quantidade']}."
                )

    def _ler_personalizacoes(self, itens: dict[int, dict]) -> None:
        for linha in self._tabela("ped_personalizacoes"):
            tipo = self._texto(linha[2])
            arte = self._texto(linha[3])
            local = self._texto(linha[5])
            detalhes = self._texto(linha[7])

            if all(v is None for v in (self._texto(linha[0]), tipo, arte, local, detalhes)):
                continue

            onde = f"Bordados e estampas, linha {linha[0].row}"
            numero = self._inteiro(linha[0], f"{onde}, item")
            tipo = TIPOS_PERSONALIZACAO.get(tipo.upper()) if tipo else None

            if numero not in itens:
                self._erro(f"{onde}: o item não existe na ordem.")
            elif tipo is None or arte is None or local is None:
                self._erro(f"{onde}: preencha tipo, arte e local.")
            else:
                itens[numero]["personalizacoes"].append({
                    "tipo": tipo,
                    "arte": arte,
                    "local": local,
                    "detalhes": detalhes,
                })

    def _ler_parcelas(self) -> list[dict]:
        parcelas = []

        for numero, linha in enumerate(self._tabela("ped_tabela_parcelas"), start=1):
            onde = f"Parcela {numero}"
            valor = self._centavos(linha[2], f"{onde}, valor")
            vencimento = self._data(linha[1], f"{onde}, vencimento")
            pago_em = self._data(linha[3], f"{onde}, pago em")
            forma = self._texto(linha[4])

            if (pago_em is None) != (forma is None):
                self._erro(f"{onde}: preencha a data e a forma do pagamento.")

            if not valor:
                if pago_em or forma:
                    self._erro(f"{onde}: há pagamento, mas não há valor.")
                continue

            # "1/3  Entrada" -> "Entrada"
            referencia = self._texto(linha[0]) or onde
            referencia = re.sub(r"^\d+/\d+\s+", "", referencia)

            if numero > 1 and vencimento is None:
                self.avisos.append(f"{onde}: sem data de vencimento.")

            parcelas.append({
                "numero": numero,
                "referencia": referencia,
                "valor_centavos": valor,
                "vencimento": vencimento,
                "pago_em": pago_em,
                "forma": forma.upper() if forma else None,
            })

        if parcelas and parcelas[0]["pago_em"] is None:
            self.avisos.append("A entrada ainda não está marcada como paga.")

        return parcelas

    def _conferir_totais(self, itens: dict[int, dict], parcelas: list[dict]) -> None:
        # Com item incompleto, a soma daria errado e só repetiria o problema
        if any(
            item["quantidade"] is None or item["preco_unit_centavos"] is None
            for item in itens.values()
        ):
            return

        total = sum(
            item["quantidade"] * item["preco_unit_centavos"]
            for item in itens.values()
        )
        total_planilha = self._centavos(self._celula("ped_total"), "Total do pedido")
        total_orcamento = self._centavos(self._celula("orc_total"), "Total do orçamento")
        total_parcelas = sum(p["valor_centavos"] for p in parcelas)

        if total_planilha is not None and total != total_planilha:
            self._erro(
                f"A soma dos itens é {em_reais(total)} "
                f"e o total da planilha é {em_reais(total_planilha)}."
            )

        if total_parcelas != total:
            self._erro(
                f"As parcelas somam {em_reais(total_parcelas)} "
                f"e o pedido soma {em_reais(total)}."
            )

        if total_orcamento and total_orcamento != total:
            self.avisos.append(
                f"O total é diferente do orçamento, que é {em_reais(total_orcamento)}."
            )

    # ---------- Células ----------

    def _tabela(self, nome: str):
        aba, intervalo = next(self.planilha.defined_names[nome].destinations)
        return self.planilha[aba][intervalo]

    def _celula(self, nome: str):
        return self._tabela(nome)

    def _vazia(self, nome: str) -> bool:
        return self._texto(self._celula(nome)) is None

    def _texto(self, celula) -> str | None:
        valor = celula.value

        if celula.data_type == "e":
            self._erro(
                f"{celula.parent.title}, célula {celula.coordinate}: "
                f"fórmula com erro ({valor})."
            )
            return None

        if isinstance(valor, float) and valor.is_integer():
            valor = int(valor)

        texto = "" if valor is None else str(valor).strip()

        return texto or None

    def _numero(self, celula, onde: str) -> Decimal | None:
        if self._texto(celula) is None:
            return None

        if not isinstance(celula.value, (int, float)) or celula.value < 0:
            self._erro(f"{onde}: \"{celula.value}\" não é um número válido.")
            return None

        return Decimal(str(celula.value))

    def _inteiro(self, celula, onde: str) -> int | None:
        # O código do cliente e os números de item podem vir como texto
        texto = self._texto(celula)

        if texto is not None and texto.isdecimal():
            return int(texto)

        numero = self._numero(celula, onde)

        if numero is None:
            return None

        if numero != numero.to_integral_value():
            self._erro(f"{onde}: \"{celula.value}\" deve ser um número inteiro.")
            return None

        return int(numero)

    def _centavos(self, celula, onde: str) -> int | None:
        return self._multiplicar(celula, onde, 100, "2 casas decimais")

    def _milesimos(self, celula, onde: str) -> int | None:
        return self._multiplicar(celula, onde, 1000, "3 casas decimais") or None

    def _multiplicar(self, celula, onde: str, fator: int, limite: str) -> int | None:
        numero = self._numero(celula, onde)

        if numero is None:
            return None

        exato = numero * fator
        arredondado = exato.quantize(Decimal("1"), rounding=ROUND_HALF_UP)

        # A folga cobre a imprecisão do Excel, como 59,879999999999995
        if abs(exato - arredondado) > Decimal("0.0001"):
            self._erro(f"{onde}: use no máximo {limite}.")
            return None

        return int(arredondado)

    def _data(self, celula, onde: str) -> str | None:
        valor = celula.value

        if isinstance(valor, datetime):
            return valor.date().isoformat()

        if isinstance(valor, date):
            return valor.isoformat()

        texto = self._texto(celula)

        if texto is None:
            return None

        try:
            return datetime.strptime(texto, "%d/%m/%Y").date().isoformat()
        except ValueError:
            self._erro(f"{onde}: \"{texto}\" não é uma data válida.")
            return None


def em_reais(centavos: int) -> str:
    texto = f"{centavos / 100:,.2f}"

    return "R$ " + texto.replace(",", "_").replace(".", ",").replace("_", ".")