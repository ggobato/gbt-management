CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    numero_op TEXT NOT NULL CHECK (length(trim(numero_op)) > 0),
    numero_orcamento TEXT,
    data_pedido TEXT NOT NULL,
    entrega_prevista TEXT,
    contato TEXT,
    telefone TEXT,
    vendedor TEXT,
    observacoes TEXT,
    cancelado_em TEXT,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE INDEX idx_pedidos_cliente_id ON pedidos (cliente_id);
CREATE INDEX idx_pedidos_usuario_id ON pedidos (usuario_id);
CREATE UNIQUE INDEX idx_pedidos_numero_op ON pedidos (numero_op) WHERE cancelado_em IS NULL;

CREATE TABLE itens_pedido (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    numero INTEGER NOT NULL CHECK (numero > 0),
    modelo TEXT NOT NULL CHECK (length(trim(modelo)) > 0),
    genero TEXT NOT NULL CHECK (genero IN ('masculino', 'feminino', 'unissex')),
    tecido TEXT,
    cor_principal TEXT,
    cores_secundarias TEXT,
    gola TEXT,
    manga TEXT,
    aviamentos TEXT,
    detalhes TEXT,
    tecido_por_peca_milesimos INTEGER CHECK (tecido_por_peca_milesimos > 0),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    preco_unit_centavos INTEGER NOT NULL CHECK (preco_unit_centavos >= 0),
    UNIQUE (pedido_id, numero),
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE TABLE tamanhos_item (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    tamanho TEXT NOT NULL CHECK (length(trim(tamanho)) > 0),
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    UNIQUE (item_id, tamanho),
    FOREIGN KEY (item_id) REFERENCES itens_pedido (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE TABLE personalizacoes_item (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('bordado', 'estampa', 'sublimacao')),
    arte TEXT NOT NULL CHECK (length(trim(arte)) > 0),
    local TEXT NOT NULL CHECK (length(trim(local)) > 0),
    detalhes TEXT,
    FOREIGN KEY (item_id) REFERENCES itens_pedido (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE INDEX idx_personalizacoes_item_item_id ON personalizacoes_item (item_id);

CREATE TABLE pedidos_anexos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    nome_original TEXT NOT NULL CHECK (length(trim(nome_original)) > 0),
    caminho TEXT NOT NULL UNIQUE CHECK (length(trim(caminho)) > 0),
    mime_type TEXT,
    tamanho_bytes INTEGER NOT NULL CHECK (tamanho_bytes >= 0),
    descricao TEXT CHECK (length(trim(descricao)) > 0),
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE INDEX idx_pedidos_anexos_pedido_id ON pedidos_anexos (pedido_id);

CREATE TABLE formas_pagamento (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL UNIQUE CHECK (length(trim(nome)) > 0),
    permite_receber INTEGER NOT NULL CHECK (permite_receber IN (0, 1)),
    permite_pagar INTEGER NOT NULL CHECK (permite_pagar IN (0, 1)),
    ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1))
) STRICT;

INSERT INTO formas_pagamento (nome, permite_receber, permite_pagar)
VALUES
    ('PIX', 1, 1),
    ('BOLETO', 1, 1),
    ('TRANSFERÊNCIA', 1, 1);

CREATE TABLE parcelas_receber (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    numero INTEGER NOT NULL CHECK (numero > 0),
    valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
    vencimento TEXT,
    referencia TEXT NOT NULL CHECK (length(trim(referencia)) > 0),
    cancelado_em TEXT,
    UNIQUE (pedido_id, numero),
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE TABLE recebimentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parcela_id INTEGER NOT NULL,
    forma_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
    data TEXT NOT NULL,
    referencia TEXT CHECK (length(trim(referencia)) > 0),
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estornado_em TEXT,
    motivo_estorno TEXT,
    FOREIGN KEY (parcela_id) REFERENCES parcelas_receber (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    FOREIGN KEY (forma_id) REFERENCES formas_pagamento (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) STRICT;

CREATE INDEX idx_recebimentos_parcela_id ON recebimentos (parcela_id);
CREATE INDEX idx_recebimentos_forma_id ON recebimentos (forma_id);
CREATE INDEX idx_recebimentos_usuario_id ON recebimentos (usuario_id);