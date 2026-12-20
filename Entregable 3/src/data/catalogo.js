export default {
  "vehiculos": [
    {"id": "moto", "nombre": "Motocicleta"},
    {"id": "automovil", "nombre": "Automóvil"},
    {"id": "suv", "nombre": "SUV"},
    {"id": "pickup", "nombre": "4x4 / Pick-up"}
  ],
  "lavados": [
    {
      "id": "basico", "nombre": "Básico", "descripcion": "El cuidado esencial para tu exterior.",
      "incluye": ["Lavado completo exterior", "Abrillantado de llantas"],
      "precios": {"moto": 5990, "automovil": 8990, "suv": 11990, "pickup": 11990}
    },
    {
      "id": "premium", "nombre": "Premium", "descripcion": "Limpieza y cuidado por dentro y por fuera.",
      "incluye": ["Lavado exterior de un paso", "Abrillantado de llantas", "Limpieza interior", "Restauración de partes negras"],
      "precios": {"moto": 8990, "automovil": 14990, "suv": 17990, "pickup": 19990}
    },
    {
      "id": "ceramico", "nombre": "Premium cerámico", "descripcion": "Una limpieza más completa con acabado cerámico.",
      "incluye": ["Lavado exterior de dos pasos con finalización de shampoo cerámico", "Abrillantado de llantas", "Lavado de motor en seco", "Limpieza interior", "Restauración de partes negras"],
      "precios": {"moto": 11990, "automovil": 18990, "suv": 21990, "pickup": 23990}
    }
  ]
};
