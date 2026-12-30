/* ============================================================
   NEW SOFA CLEAN — Configuração central do site
   Edite apenas este arquivo para mudar telefone, preços e textos
   principais do sistema de agendamento.
   ============================================================ */
window.NSC_CONFIG = {
  brand: "NEW SOFA CLEAN",

  /* WhatsApp da empresa (formato: 55 + DDD + número, só dígitos) */
  whatsapp: "5519981610430",
  whatsappDisplay: "(19) 98161-0430",
  email: "newsofaclean@hotmail.com",
  instagram: "@lavanderia_newsofaclean",
  hours: "Segunda a sábado, em dois períodos: 8h e 13h30",
  paymentMethods: ["Pix", "Dinheiro", "Cartão de débito e crédito"],
  serviceRegion: "Atendimento em domicílio em Americana, Sumaré, Nova Odessa e Campinas",

  /* Regras do combo */
  comboMinItems: 2,      // a partir de quantos itens o desconto vale
  comboDiscount: 0.10,   // 10% de desconto

  /* Horários exibidos no agendamento — dois períodos por dia: manhã (8h) e tarde (13h30) */
  timeSlots: ["08:00", "13:30"],

  /* Serviços e preços "a partir de" (R$) */
  services: [
    {
      id: "sofa2",
      name: "Sofá 2 lugares",
      desc: "Higienização completa do tecido, assentos, encostos, braços e almofadas.",
      price: 180,
      icon: "sofa",
      tag: ""
    },
    {
      id: "sofa3",
      name: "Sofá 3 lugares",
      desc: "Lavagem profunda com pré-tratamento de manchas e extração de sujeira.",
      price: 240,
      icon: "sofa",
      tag: "Mais pedido"
    },
    {
      id: "sofa4",
      name: "Sofá 4 lugares ou maior",
      desc: "Ideal para sofás grandes, familiares, com muito uso no dia a dia.",
      price: 290,
      icon: "sofa",
      tag: ""
    },
    {
      id: "sofaRetratil",
      name: "Sofá retrátil ou modular",
      desc: "Cuidado especial nas partes móveis, mecanismos e tecidos delicados.",
      price: 300,
      icon: "sofa",
      tag: ""
    },
    {
      id: "poltrona",
      name: "Poltrona ou puff",
      desc: "Renove aquela poltrona favorita ou o puff da sala com cheirinho de novo.",
      price: 90,
      icon: "armchair",
      tag: ""
    },
    {
      id: "colchao",
      name: "Colchão (solteiro ou casal)",
      desc: "Higienização contra ácaros, manchas, odores e suor. Dormir bem faz bem.",
      price: 180,
      icon: "bed",
      tag: ""
    },
    {
      id: "cadeiras",
      name: "Cadeira ou banqueta",
      desc: "Valor por unidade. Perfeito para salas de jantar e cadeiras de escritório.",
      price: 35,
      icon: "chair",
      tag: ""
    },
    {
      id: "tapete",
      name: "Tapete ou carpete (até 2 m²)",
      desc: "Remoção de poeira, pelos de animais e sujeira acumulada no fundo.",
      price: 80,
      icon: "rug",
      tag: ""
    },
    {
      id: "automotivo",
      name: "Bancos automotivos",
      desc: "Lavagem completa dos bancos e estofados do seu carro, com secagem rápida.",
      price: 250,
      icon: "car",
      tag: ""
    }
  ]
};
