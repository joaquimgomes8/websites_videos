# Projeto de animação 3D

Personagem original de coelho criado com malhas procedurais em Three.js; não requer GLB ou
imagem aplicada como textura. O rig separa cabeça, orelhas, cauda, quatro patas, joelhos e
tornozelos para controle e evolução de animação.

## Executar

O Three.js vem de CDN e requer internet. Na pasta do projeto, rode:

```powershell
python -m http.server 8000
```

Abra `http://localhost:8000`. Não abra o HTML diretamente por `file://`, pois o navegador
bloqueia módulos ES.

`?fit=1` ajusta a prévia à janela e `?autoplay=0` desativa a reprodução automática.

## API do navegador

- `Animation.play()` / `Animation.stop()` — inicia ou interrompe o movimento.
- `Animation.renderAt(segundos)` — renderiza um quadro determinístico.
- `Animation.setGait("walk" ou "run")` — seleciona caminhada ou corrida.
- `Animation.setPositionX(x)`, `setSpeed(v)`, `setDirection(1 ou -1)` e `setDuration(segundos)`.
- `Animation.rig` — grupos articulados de cabeça, orelhas, patas e cauda.
- `window.animationReady` e `window.animationDone` — estado para o gravador.

A área de gravação permanece em 1920×1080 e o fundo permanece preto.
