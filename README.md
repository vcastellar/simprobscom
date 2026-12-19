# ProbLab

ProbLab es una herramienta web educativa para calcular, simular y visualizar conceptos estadísticos directamente en el navegador. Está pensada para estudiantes, docentes, analistas y cualquier persona que necesite resolver problemas de probabilidad e inferencia sin instalar software adicional.

---

## 🚀 Características

- Calculadoras de distribuciones de probabilidad continuas y discretas.
- Tablas estadísticas online para valores críticos, CDF y cuantiles.
- Calculadoras de tamaños muestrales para medias, proporciones y comparaciones.
- Intervalos de confianza y contrastes de hipótesis con explicación de supuestos.
- Código R y Python para reproducir cálculos y procedimientos de distribuciones, intervalos de confianza, contrastes, tamaños muestrales y simulaciones, en español e inglés.
- Código de simulaciones con generadores nativos de R y NumPy y gráficos en R base y Matplotlib; los resultados aleatorios pueden variar entre entornos.
- Herramientas de test A/B: z-test, enfoque bayesiano, potencia y simulación.
- Resultados visuales inmediatos y funcionamiento completamente en el navegador.

---

## 🌐 Acceso a la herramienta

Puedes usar la versión online aquí:

👉 **https://problabtools.com**

---

## 📦 Tecnologías utilizadas

- **HTML5**
- **CSS3**
- **JavaScript**
- Gráficos generados dinámicamente en el navegador

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Si deseas mejorar la herramienta, abrir issues o proponer nuevas calculadoras, distribuciones o ejemplos resueltos, no dudes en participar.

Las instrucciones para ejecutar las pruebas numéricas y del código R/Python están en [tests/README.md](tests/README.md).

### Hoja de estilos compartida

Edita `style_new.css`. Antes de publicar, genera `style_new.min.css` y actualiza
la versión de sus enlaces en las páginas HTML con estos comandos desde la raíz
del repositorio.

```sh
python3 -m pip install rcssmin==1.2.2
python3 minify_css.py
```

Incluye el archivo generado y los enlaces actualizados en el mismo cambio.
`python3 minify_css.py --check` comprueba que todo esté al día sin modificar archivos.

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia MIT.
