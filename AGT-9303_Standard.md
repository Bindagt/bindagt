# AGT-9303
## Agent Identity Standard

> **Versión:** 1.4.2
> **Estado:** Draft — Request for Adoption
> **Repositorio canónico:** github.com/bindagt/bindagt
> **URL de referencia:** bindagt.com/agt9303
> **Cambios v1.4.2:** §5 añade el sexto estado de dominio `transfer_expired` (L1 status 5, `Smart_Contract_L1_Spec.md` §4/§8 — Time-Lock de transferencia expirado sin `finalizeTransfer` ni `cancelTransfer`). Existía en el contrato desde antes de v1.2 pero nunca se documentó en el estándar; detectado como contradicción real durante la Fase 1 de `Guia_Ejecucion_Fases_AGT9303_Plugin.md` (la API devolvía este valor sin que el estándar lo definiera). §4.3 `domain_status` amplía su lista de valores válidos para incluirlo. No es v1.5 — ese número ya está reservado en la hoja de ruta (§13) para la firma EIP-712 del emisor; este es un parche de documentación de un estado que el contrato ya emitía.
> **Cambios v1.4.1:** §4.2 `agent_type` inmutabilidad en v1: el tipo (public/private/ephemeral) se define al anclar (`anchorAgent`) y no puede cambiarse. Para cambiar tipo, crear nuevo agente.
> **Cambios v1.4:** §6 ampliado: soporte de dominios internacionalizados (IDN) en el `agent_id`. El identificador canónico usa siempre Punycode. La representación legible incluye ambas formas: Punycode primero, Unicode entre paréntesis. Ejemplos válidos e inválidos actualizados. Campo `domain` en §4.2 aclarado: siempre Punycode para IDN. §13 hoja de ruta corregida: v1.4 = IDN, no multi-wallet. §4.3 `verify_url` matizado: sin auth pero con rate limiting razonable; derecho a verificar siempre en L1. §7 "Forma rápida" matizada: límites de API ≠ derecho a verificar. §6 ejemplos IDN actualizados. §12 nota M-07: TLD no-ICANN lista centralizada en `config/blocked-tlds.json`. §13 hoja de ruta v1.4 = IDN, v1.5 = firma EIP-712, multi-wallet pospuesto.
> **Cambios v1.3:** Introducción del tipo `"ephemeral"` en `agent_type` (§4.2, §4.4). Los agentes efímeros son instancias off-chain de corta vida derivadas criptográficamente de un agente padre anclado en L1. No requieren anclaje propio en L1. Tres campos nuevos en el bloque `verification` exclusivos de agentes efímeros: `expires_at`, `delegation_sig`, `scope` (§4.4). Escala de TTL máximo recomendado según nivel de riesgo, justificada con datos del CrowdStrike 2026 Global Threat Report (§4.4). Nuevo §4.4 completo: especificación de agentes efímeros. Ejemplo de documento efímero añadido a §8. Comportamiento de receptores ante `agent_type: "ephemeral"` documentado en §7.
> **Cambios v1.2:** Añadido el estado `transfer_pending` a los valores válidos de `domain_status` (§4.3, §5). Refleja el Time-Lock de 72h adoptado en el protocolo BindAgt para proteger las transferencias de raíz contra secuestro DNS. Los agentes bajo una raíz en `transfer_pending` siguen siendo válidos: la transferencia no está consumada hasta que se ejecute `finalizeTransfer`. Sustitución del término "wallet de control" por "controlKey" en §5, coherente con el modelo de custodia agnóstico del protocolo.
> **Cambios v1.1:** Campo `issuer_address` añadido al bloque `verification`. Obligatorio para oracles de tercero; opcional para BindAgt (implementación de referencia). Permite verificar sin intermediarios que el emisor es un oracle autorizado en L1 via `isAuthorizedOracle(issuer_address)`.
> **Analogía:** ICAO 9303 es el estándar que hace que todos los pasaportes humanos del mundo sean legibles por cualquier máquina en cualquier frontera. AGT-9303 es su equivalente para agentes IA: un formato universal que permite que cualquier agente demuestre su identidad ante cualquier sistema, sin fricción, sin intermediarios, sin ambigüedad.

---

## 1. Propósito

AGT-9303 define el formato universal y mínimo mediante el cual un agente IA demuestra su identidad ante cualquier sistema externo de forma verificable, interoperable y legible por máquinas.

El problema que resuelve: hoy cualquier agente puede afirmar ser Apple, OpenAI, Amazon o cualquier organización. No existe ningún estándar que defina cómo un agente demuestra criptográficamente que pertenece a una entidad real. Cada plataforma inventa su propio esquema. El resultado es un ecosistema fragmentado donde la identidad de un agente no es verificable ni portable.

AGT-9303 no inventa identidades nuevas. Hereda la confianza que ya existe en el sistema DNS mundial y la hace legible para la economía de agentes IA.

**La regla fundamental:** si controlas `apple.com`, puedes demostrar que un agente IA pertenece a Apple. AGT-9303 es el formato en el que esa prueba viaja.

---

## 2. Principios de Diseño

**Herencia sobre creación.** AGT-9303 no genera identidades. Las hereda del sistema DNS, la infraestructura de confianza más consolidada de internet. Apple no necesita registrarse en ningún sistema nuevo: ya demostró durante décadas que controla `apple.com`.

**Hechos verificables, nunca juicios.** AGT-9303 no almacena reputación, no calcula puntuaciones, no juzga comportamientos. Solo registra hechos comprobables: un dominio está verificado o no lo está; un agente pertenece a ese dominio o no pertenece. La interpretación de esos hechos es responsabilidad del consumidor.

**Semántica sobre sintaxis.** Los nombres de campo son inglés descriptivo sin abreviaciones. `domain_verified` no necesita documentación. `onchain_hash` tampoco. Un agente que nunca ha visto AGT-9303 infiere el significado igual que un humano lee un formulario bien diseñado.

**Verificable sin intermediarios.** La prueba definitiva siempre es una lectura pública en Ethereum L1. Ningún consumidor necesita confiar en BindAgt para verificar: puede ir directamente a la blockchain.

**Minimalidad obligatoria.** Dos bloques en el core. Sin extensiones propietarias en el núcleo. La complejidad se añade en extensiones versionadas, nunca en el core.

**Agnóstico al consumidor.** AGT-9303 es legible por humanos, por código y por LLMs sin entrenamiento previo ni documentación adicional. El formato está diseñado para que un modelo de lenguaje infiera su significado de la misma forma que infiere el de cualquier JSON bien nombrado.

---

## 3. Diferencia fundamental con otros estándares

| | AGT-9303 | W3C DID | ERC-8004 | SPIFFE |
|---|---|---|---|---|
| Fuente de verdad | DNS + Ethereum L1 | Blockchain o servidor | Ethereum | PKI corporativa |
| Reputación | No. Nunca. | No | Sí | No |
| Legible por LLMs | Sí, por diseño | No | No | No |
| Verificación sin intermediario | Sí, directa en L1 | Depende del método | Sí | No |
| Pensado para agentes IA | Sí | No (identidad humana) | Sí | No (workloads internos) |
| Hereda DNS | Sí | No | No | No |

AGT-9303 no reemplaza estos estándares. Define una capa de presentación específica para la economía de agentes IA, compatible con ellos como capa subyacente cuando sea necesario.

---

## 4. Especificación del Documento

### 4.1 Estructura raíz

Un documento AGT-9303 es un objeto JSON con exactamente dos bloques obligatorios:

```json
{
  "identity": { ... },
  "verification": { ... }
}
```

No se permiten campos en la raíz fuera de estos dos. Las extensiones van dentro de los bloques bajo la clave `extensions` y deben estar versionadas.

### 4.2 Bloque `identity`

Contiene los datos de identificación del agente. Permanentes una vez registrados.

```json
"identity": {
  "agent_id": "agt://apple.com/siri",
  "protocol": "AGT-9303:1.2",
  "issuer": "bindagt.com",
  "domain": "apple.com",
  "agent_path": "siri",
  "agent_type": "public",
  "registered_at": 1748908234
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `agent_id` | string | Sí | Identificador completo del agente. Formato: `agt://dominio/path`. Único, estable, no cambia una vez asignado. |
| `protocol` | string | Sí | Siempre `"AGT-9303:1.2"` en esta versión. Identifica el estándar y versión. |
| `issuer` | string | Sí | Dominio del sistema que emitió este documento. `"bindagt.com"` para registros BindAgt; el dominio del oracle de tercero en otros casos. |
| `domain` | string | Sí | Dominio raíz verificado. Ejemplo: `"apple.com"`. Solo dominios raíz; no se admiten subdominios en v1. |
| `agent_path` | string | Sí | Ruta del agente bajo el dominio raíz. Ejemplo: `"siri"`, `"customer-support"`, `"api-finance"`. Definida libremente por el propietario del dominio. |
|| `agent_type` | string | Sí | `"public"` si el agente es visible en el explorer. `"private"` si solo el hash es público. `"ephemeral"` si es una instancia off-chain de corta vida derivada de un agente padre. Ver §4.4. **En v1, `agent_type` se define al anclar el agente (`anchorAgent`) y es inmutable. Para cambiar tipo, crear nuevo agente con el tipo deseado.** |
| `registered_at` | integer | Sí | Unix timestamp del momento de registro del agente. |

**Regla:** si un campo opcional no tiene valor, se omite. Nunca se devuelve `null`. Para agentes de tipo `"private"`, los campos `agent_path` y `agent_id` se omiten del documento público; solo se expone el hash en el bloque `verification`. **En v1, `agent_type` es inmutable: se define en `anchorAgent` y no hay operación de cambio. Para cambiar tipo, crear nuevo agente.**

### 4.3 Bloque `verification`

Contiene las pruebas verificables de que el dominio está verificado y el agente es legítimo. Es el núcleo diferencial de AGT-9303 respecto a cualquier otro estándar.

```json
"verification": {
  "domain_verified": true,
  "domain_status": "active",
  "onchain_hash": "0x7f3a9b2c...",
  "onchain_network": "ethereum",
  "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
  "issuer_address": "0xabc123...",
  "domain_renewed_at": 1748908234,
  "domain_expires_at": 1780444234,
  "verify_url": "https://api.bindagt.com/v1/verify/0x7f3a9b2c"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `domain_verified` | boolean | Sí | `true` si el dominio raíz ha superado la verificación DNS. `false` nunca aparece: un dominio no verificado no tiene documento AGT-9303. |
| `domain_status` | string | Sí | Estado actual del dominio. Valores: `"active"`, `"transfer_pending"`, `"suspended"`, `"expired"`, `"transferred"`, `"transfer_expired"`. Ver §5. |
| `onchain_hash` | string | Sí | Hash del agente anclado en Ethereum L1. Es la prueba criptográfica definitiva. Lectura pública y gratuita. |
| `onchain_network` | string | Sí | Red donde está anclado el hash raíz. Siempre `"ethereum"` para la raíz. |
| `onchain_url` | string | Sí | URL del explorador blockchain donde verificar el hash directamente, sin pasar por BindAgt. |
| `issuer_address` | string | Sí (oracles de tercero) | Dirección ETH del oracle que emitió este documento. Permite verificar sin intermediarios que el emisor está en el mapping `authorizedOracles` del contrato maestro via `isAuthorizedOracle(issuer_address)`. Obligatorio para cualquier oracle distinto de BindAgt. |
| `domain_renewed_at` | integer | Sí | Unix timestamp de la última renovación verificada del dominio. |
| `domain_expires_at` | integer | Sí | Unix timestamp de cuándo expira el registro si no se renueva. |
|| `verify_url` | string | Sí | URL pública que devuelve este mismo documento AGT-9303 en tiempo real. **Accesible sin autenticación, sujeto a políticas razonables de uso del emisor (rate limiting, throttling).** El derecho a verificar **siempre** está disponible mediante lectura directa en L1 (`isValidAgent`), gratuita y sin limitaciones. Los límites de la API solo aplican a la conveniencia del formato, no al derecho a verificar. |

### 4.4 Agentes efímeros (`agent_type: "ephemeral"`)

> **⚠️ Estado de implementación (2026-07-22):** esta sección está **especificada pero NO implementada en la implementación de referencia v1**. BindAgt no emite ni verifica agentes efímeros todavía: su SDK y su plugin los **rechazan** de forma explícita, que es el comportamiento seguro que exige esta misma sección ("un receptor que no reconoce el tipo debe rechazar el documento"). En concreto, la verificación de `delegation_sig` (paso 3 del algoritmo de abajo) no existe aún en ningún emisor ni receptor de referencia. Cualquier implementador que quiera soportarlos debe escribir esos tres pasos por su cuenta. Previsto para v2 — ver §13.

Los agentes efímeros son instancias de corta vida creadas off-chain por el propietario de un agente padre anclado en L1. No requieren anclaje propio en L1 ni intervención de BindAgt. Son emitidos y verificados localmente por las partes implicadas.

**Principio de diseño:** un agente efímero hereda su credibilidad del agente padre, que a su vez la hereda de la raíz en L1, que la hereda del DNS. Sin un agente padre anclado en L1, el certificado efímero no tiene cadena de confianza. El anclaje en L1 sigue siendo el requisito previo y el activo de valor.

**Caso de uso típico:** tareas atómicas de corta duración — micro-negociaciones, auditorías puntuales, transacciones únicas, pipelines de procesamiento — donde crear un agente permanente en L1 no tiene sentido operativo ni económico.

#### Estructura del documento efímero

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri/eph-7f3a9b2c",
    "protocol": "AGT-9303:1.3",
    "issuer": "apple.com",
    "domain": "apple.com",
    "agent_path": "siri/eph-7f3a9b2c",
    "agent_type": "ephemeral",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x7f3a9b2c...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
    "scope": "high",
    "expires_at": 1748908534,
    "delegation_sig": "0x..."
  }
}
```

#### Campos exclusivos de agentes efímeros en `verification`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `onchain_hash` | string | Sí | Hash del **agente padre** en L1. No del microagente — el microagente no tiene hash propio. Este campo es la raíz de la cadena de confianza. |
| `scope` | string | Sí | Nivel de riesgo de las operaciones autorizadas. Valores: `"high"`, `"medium"`, `"low"`. Determina el TTL máximo recomendado. Ver tabla de TTL. |
| `expires_at` | integer | Sí | Unix timestamp de expiración del certificado. Tras este momento el documento es inválido. Cualquier receptor debe rechazarlo. |
| `delegation_sig` | string | Sí | Firma criptográfica de la `controlKey` del dominio raíz sobre el conjunto `{agent_id, onchain_hash, scope, expires_at}`. El receptor verifica esta firma contra la `controlKey` pública registrada en L1 para el dominio. |

**Campos ausentes en agentes efímeros:** `issuer_address`, `domain_renewed_at`, `domain_expires_at`, `verify_url`. Los agentes efímeros no tienen endpoint de verificación permanente — su prueba es local y temporal.

#### Escala de TTL máximo recomendado

El TTL máximo recomendado varía según el `scope` declarado. La justificación es empírica: el CrowdStrike 2026 Global Threat Report mide el breakout time medio (tiempo desde robo de credencial hasta movimiento lateral) en **29 minutos**, con el caso más rápido en **27 segundos** y exfiltración de datos en **4 minutos** en los casos más agresivos. Un certificado efímero robado tiene una ventana de daño acotada por su TTL — cuanto menor es el TTL, menor es esa ventana.

| Scope | TTL máximo recomendado | Casos de uso típicos | Justificación de seguridad |
|---|---|---|---|
| `"high"` | **5 minutos** | Pagos, firma de contratos, operaciones irreversibles | Por debajo del tiempo medio de exfiltración (4 min en el percentil más rápido). Ventana de daño mínima. |
| `"medium"` | **15 minutos** | Escritura, transacciones menores, actualizaciones de estado | Por debajo del breakout time medio (29 min). Cubre la mayoría de tareas atómicas reales. |
| `"low"` | **60 minutos** | Solo lectura, consultas, verificaciones | Riesgo bajo por scope limitado. Sin acciones irreversibles posibles. |

**Importante:** estos valores son recomendaciones del estándar, no límites técnicamente enforceados. AGT-9303 es un protocolo, no un árbitro. Una empresa que emita certificados con TTL superiores a los recomendados asume el riesgo correspondiente. El receptor siempre puede imponer sus propios límites de aceptación independientemente del TTL declarado.

#### Verificación de un agente efímero

Un receptor que recibe un documento `agent_type: "ephemeral"` debe ejecutar tres pasos en orden:

```javascript
// Paso 1: ¿ha expirado el certificado?
const now = Math.floor(Date.now() / 1000);
if (doc.verification.expires_at < now) {
  throw new Error("Ephemeral certificate expired");
}

// Paso 2: ¿el agente padre existe y es válido en L1?
const { valid } = await contract.isValidAgent(doc.verification.onchain_hash);
if (!valid) {
  throw new Error("Parent agent not valid in L1");
}

// Paso 3: ¿la firma es válida contra la controlKey del dominio?
const controlKey = await contract.getControlKey(domain);
const message = keccak256(agent_id + onchain_hash + scope + expires_at);
const sigValid = verifySignature(controlKey, message, doc.verification.delegation_sig);
if (!sigValid) {
  throw new Error("Invalid delegation signature");
}

// Los tres pasos pasan: agente efímero válido
```

Los tres pasos son necesarios. Un certificado que pasa la verificación criptográfica pero tiene el padre inválido en L1 no es aceptable — la cadena de confianza está rota. Un certificado con firma válida y padre válido pero expirado tampoco es aceptable.

#### Comportamiento del receptor ante `agent_type` desconocido

Un receptor que no reconoce `"ephemeral"` como valor de `agent_type` debe rechazar el documento. El comportamiento seguro por defecto ante un tipo desconocido es la denegación, no la aceptación. Esto es coherente con el principio de minimalidad del estándar: lo que no se conoce explícitamente no se acepta implícitamente.

#### Lo que BindAgt no hace con agentes efímeros

- No los emite. Los emite el propietario del dominio con su `controlKey`.
- No los indexa. No aparecen en el explorer ni en la API.
- No los revoca. La revocación implícita ocurre por expiración del TTL o por rotación de la `controlKey` en L1.
- No los monetiza en v1. Son protocolo puro. El valor de negocio está en el anclaje del agente padre que los hace posibles.

---

## 5. Estados del dominio

AGT-9303 define seis estados posibles para un dominio verificado. Los estados no los decide BindAgt: derivan de la realidad DNS y de la mecánica de transferencia del protocolo.

| Estado | Condición | Efecto sobre los agentes |
|---|---|---|
| `active` | El registro TXT de verificación sigue presente en el DNS del dominio | Todos los agentes del dominio son válidos |
| `transfer_pending` | Se ha iniciado una transferencia de la `controlKey` y está dentro de la ventana del Time-Lock de 72h | **Todos los agentes del dominio siguen siendo válidos** (la transferencia no está consumada) |
| `suspended` | El registro TXT ha desaparecido del DNS | Todos los agentes del dominio quedan suspendidos automáticamente |
| `expired` | El dominio no renovó su registro BindAgt dentro del periodo de gracia | El documento AGT-9303 deja de ser emitido |
| `transferred` | Se ha completado la transferencia: el Time-Lock expiró sin veto y la nueva `controlKey` ha sustituido a la anterior | Los agentes anteriores quedan invalidados hasta nueva emisión |
| `transfer_expired` | El Time-Lock de 72h expiró sin que se ejecutara `finalizeTransfer` ni `cancelTransfer` — la raíz queda en limbo | Todos los agentes del dominio quedan inválidos hasta resolución manual (`finalizeTransfer` o `cancelTransfer`); el dueño actual retiene el control mientras tanto |

**Principio:** BindAgt nunca dice *"revocamos a Apple"*. Dice *"detectamos que Apple ya no controla apple.com"*. La diferencia no es semántica: es la diferencia entre ser una autoridad central y ser un espejo de la realidad DNS.

**Nota sobre `transfer_pending`:** este estado refleja una propiedad importante del protocolo. Cuando se detecta una solicitud de cambio de `controlKey` (típicamente vía un nuevo TXT en el DNS), el contrato entra en una ventana de 72h durante la cual el dueño legítimo puede vetar la operación con su clave actual. Los agentes existentes siguen activos durante esa ventana porque la transferencia aún no está consumada: solo lo está cuando se ejecuta `finalizeTransfer` tras agotarse el Time-Lock sin veto. Esto evita que iniciar una transferencia falsa pueda usarse como vector de DoS sobre la operativa del cliente. Para el detalle del flujo, ver `Oracle_Spec.md` §8.

**Nota sobre `transfer_expired`:** a diferencia de los otros cinco estados, este se computa on-the-fly a partir de `transferPendingUntil` y del timestamp del bloque — no se persiste como campo propio en el struct on-chain (`Smart_Contract_L1_Spec.md` §4, §8). Representa una transferencia que nadie resolvió: ni el dueño saliente la vetó (`cancelTransfer`) ni el oracle la consumó (`finalizeTransfer`) dentro de las 72h. Es deliberadamente distinto de `suspended`: el dominio no ha perdido su TXT de DNS, simplemente hay una transferencia sin resolver. Un receptor que ve este estado debe tratarlo como inválido (igual que `suspended`/`expired`/`transferred`) hasta que el propietario resuelva la situación — nunca se recupera automáticamente por el mero paso del tiempo.

---

## 6. Formato del Agent ID

El `agent_id` en AGT-9303 sigue el esquema:

```
agt://dominio/path
```

**Propiedades obligatorias:**
- Único globalmente (ningún otro agente puede tener el mismo `agent_id`).
- Legible por humanos y por LLMs sin decodificación.
- Estable — no cambia una vez asignado.
- El `dominio` debe ser un dominio raíz verificado en BindAgt. No se admiten subdominios.
- El `path` lo define libremente el propietario del dominio, igual que hoy define las rutas de su sitio web.

**Dominios internacionalizados (IDN):**

Los dominios internacionalizados (ej. `münchen.de`, `中文.com`) están soportados. El identificador canónico usa siempre **Punycode** — es la forma que vive en el contrato L1, en el hash y en el campo `domain` del bloque `identity`. La forma Unicode se incluye entre paréntesis únicamente como ayuda de legibilidad para humanos.

```
agt://xn--mnchen-3ya.de (münchen.de)/agente
```

El campo `domain` en el bloque `identity` refleja igualmente el Punycode canónico:

```json
"domain": "xn--mnchen-3ya.de"
```

La normalización a Punycode es responsabilidad del frontend antes de enviar al oracle. El oracle y el contrato L1 operan siempre con Punycode.

**Ejemplos válidos:**

```
agt://apple.com/siri
agt://apple.com/customer-support
agt://apple.com/api-finance
agt://openai.com/gpt-assistant
agt://bbva.com/banca-personal
agt://xn--mnchen-3ya.de (münchen.de)/agente        ← IDN válido
agt://xn--fiq228c5hs.com (中文.com)/assistant       ← IDN válido
```

**Ejemplos no válidos:**
**Ejemplos no válidos:**

```agt://developer.apple.com/siri ← subdominio no permitido en v1
agt://siri                      ← no es un dominio verificado
agt://apple.com                 ← es la raíz, no un agente
agt://münchen.de/agente         ← IDN sin normalizar; forma canónica inválida
agt://vitalik.eth/assistant     ← TLD no-ICANN no soportado en v1
agt://apple.crypto/agent        ← TLD no-ICANN no soportado en v1
```

> **Nota (M-07):** La lista completa de TLD no-ICANN bloqueados (.eth, .crypto, .nft, .wallet, .blockchain, .bitcoin, .dao, .x, TLDs Handshake) se mantiene centralizada en `config/blocked-tlds.json` (referenciada desde `BindAgt_Documento_Maestro.md` §12.4 y `Oracle_Spec.md` §3.3). Esta lista es versionada y actualizable sin cambiar código.

Para agentes privados (`agent_type: "private"`), el `agent_id` no se expone públicamente. Solo el `onchain_hash` es visible.

---

## 7. Verificación en la práctica

### Para consumidores: verificar un agente

Un sistema que recibe un agente AGT-9303 puede verificarlo de dos formas:

**Forma rápida — via API BindAgt:**

```javascript
const response = await fetch(agent.verification.verify_url);
const doc = await response.json();

if (doc.verification.domain_status === "active" ||
    doc.verification.domain_status === "transfer_pending") {
    // agente verificado y operativo
}
```

> **Nota (M-08):** `verify_url` es accesible sin autenticación, sujeto a rate limiting razonable del emisor. El derecho a verificar **siempre** está disponible mediante lectura directa en L1 (`isValidAgent`), gratuita y sin limitaciones. Los límites de la API solo aplican a la conveniencia del formato, no al derecho a verificar.

No hay SDK obligatorio. No hay autenticación. No hay registro previo.

**Forma definitiva — directamente en blockchain:**

```javascript
// Lectura directa en Ethereum L1. Coste: 0 USD.
const hash = agent.verification.onchain_hash;
const { valid } = await contract.isValidAgent(hash);

if (valid) {
    // prueba criptográfica definitiva, sin intermediarios
}
```

La función `isValidAgent` devuelve `true` tanto para raíces en estado `active` como en `transfer_pending`. La validez del agente no depende de si hay una transferencia en curso: depende de si la transferencia se ha consumado o no.

**Para documentos emitidos por oracles de tercero — verificar también el emisor:**

```javascript
// Paso 1: ¿el oracle emisor está autorizado en L1?
const issuerOk = await contract.isAuthorizedOracle(agent.verification.issuer_address);

// Paso 2: ¿el agente es válido?
const { valid } = await contract.isValidAgent(agent.verification.onchain_hash);

if (issuerOk && valid) {
    // agente válido, emitido por oracle autorizado. Sin intermediarios.
}
```

Ambos pasos son lecturas `view` en L1: gratuitas, instantáneas, sin autenticación. `issuer_address` sigue el principio de semántica sobre sintaxis (§2): legible por humanos y por agentes IA sin documentación adicional.

Esta segunda forma no requiere confiar en BindAgt ni en el oracle emisor. La prueba vive en Ethereum L1 para siempre.

### Para emisores: implementar AGT-9303

Un sistema que quiera emitir documentos AGT-9303 debe:

1. Verificar el dominio raíz en BindAgt (una sola vez).
2. Registrar cada agente on-chain (transacción directa en Ethereum L1, hash anclado en el contrato maestro).
3. Implementar un endpoint público `GET /verify/{onchain_hash}` que devuelva el documento con los dos bloques obligatorios.
4. Garantizar que `verify_url` es accesible sin autenticación de forma permanente.
5. Incluir `issuer_address` en el bloque `verification` si el emisor es un oracle de tercero (obligatorio). Para la implementación de referencia BindAgt, recomendado.
6. Reportar correctamente el estado `transfer_pending` cuando aplique, sin marcar el documento como inválido durante esa ventana.

No hay proceso de certificación en v1. Un dominio verificado en BindAgt es automáticamente un emisor válido de AGT-9303. Para operar como oracle de tercero, ver `Oracle_Third_Party_Spec.md`.

---

## 8. Documento completo — Ejemplo real

**Apple, agente público (oracle BindAgt):**

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri",
    "protocol": "AGT-9303:1.4",
    "issuer": "bindagt.com",
    "domain": "apple.com",
    "agent_path": "siri",
    "agent_type": "public",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x7f3a9b2c4d5e6f...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
    "issuer_address": "0xbindagt000...",
    "domain_renewed_at": 1748908234,
    "domain_expires_at": 1780444234,
    "verify_url": "https://api.bindagt.com/v1/verify/0x7f3a9b2c..."
  }
}
```

**Apple, agente público (oracle de tercero — ej. Cloudflare):**

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri",
    "protocol": "AGT-9303:1.4",
    "issuer": "cloudflare.com",
    "domain": "apple.com",
    "agent_path": "siri",
    "agent_type": "public",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x7f3a9b2c4d5e6f...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
    "issuer_address": "0xcloudflareabc...",
    "domain_renewed_at": 1748908234,
    "domain_expires_at": 1780444234,
    "verify_url": "https://oracle.cloudflare.com/verify/0x7f3a9b2c..."
  }
}
```

**Apple, agente privado (ej. agente interno de finanzas):**

```json
{
  "identity": {
    "protocol": "AGT-9303:1.4",
    "issuer": "bindagt.com",
    "domain": "apple.com",
    "agent_type": "private",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x3c8a1f9d2e4b7a...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x3c8a1f9d...",
    "issuer_address": "0xbindagt000...",
    "domain_renewed_at": 1748908234,
    "domain_expires_at": 1780444234,
    "verify_url": "https://api.bindagt.com/v1/verify/0x3c8a1f9d..."
  }
}
```

**Apple, agente público con transferencia en curso (dentro del Time-Lock):**

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri",
    "protocol": "AGT-9303:1.4",
    "issuer": "bindagt.com",
    "domain": "apple.com",
    "agent_path": "siri",
    "agent_type": "public",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "transfer_pending",
    "onchain_hash": "0x7f3a9b2c4d5e6f...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
    "issuer_address": "0xbindagt000...",
    "domain_renewed_at": 1748908234,
    "domain_expires_at": 1780444234,
    "verify_url": "https://api.bindagt.com/v1/verify/0x7f3a9b2c..."
  }
}
```

Para el agente privado, `agent_id` y `agent_path` no se exponen. El hash existe en L1 y es verificable, pero nadie puede descubrir qué agentes tiene Apple mirando el documento público.

Para el agente en `transfer_pending`, el documento sigue siendo emitido y el agente sigue siendo válido: la transferencia no está consumada. Es responsabilidad del consumidor decidir si quiere proceder con un agente cuya raíz está en proceso de cambio de control (en la mayoría de los casos, la respuesta es sí, porque el cambio aún no ha ocurrido y podría ser vetado).

**Apple, agente efímero (instancia off-chain de corta vida):**

```json
{
  "identity": {
    "agent_id": "agt://apple.com/siri/eph-7f3a9b2c",
    "protocol": "AGT-9303:1.4",
    "issuer": "apple.com",
    "domain": "apple.com",
    "agent_path": "siri/eph-7f3a9b2c",
    "agent_type": "ephemeral",
    "registered_at": 1748908234
  },
  "verification": {
    "domain_verified": true,
    "domain_status": "active",
    "onchain_hash": "0x7f3a9b2c4d5e6f...",
    "onchain_network": "ethereum",
    "onchain_url": "https://etherscan.io/tx/0x7f3a9b2c...",
    "scope": "high",
    "expires_at": 1748908534,
    "delegation_sig": "0xd4e5f6a7b8c9..."
  }
}
```

`onchain_hash` apunta al agente padre `agt://apple.com/siri` anclado en L1, no al microagente. El microagente no tiene hash propio. `expires_at` es `registered_at + 300` (5 minutos, TTL máximo recomendado para scope `"high"`). `delegation_sig` es la firma de la `controlKey` de `apple.com` sobre `{agent_id, onchain_hash, scope, expires_at}`. `issuer` es el dominio de la empresa emisora, no BindAgt — BindAgt no interviene en la emisión.

---

## 9. Interoperabilidad con estándares existentes

AGT-9303 no reemplaza estándares existentes. Define una capa de presentación específica para la economía de agentes IA, compatible con ellos.

| Estándar | Relación con AGT-9303 |
|---|---|
| **W3C DID** | El `agent_id` puede ser también un DID. AGT-9303 es compatible como capa de presentación sobre DIDs. |
| **W3C Verifiable Credentials** | El bloque `verification` puede exponerse como VC emitida por BindAgt. |
| **OpenID Connect** | BindAgt puede actuar como OpenID Provider. No hay conflicto. |
| **ICAO 9303** | Inspiración conceptual. AGT-9303 adopta la filosofía de zonas de datos estandarizadas y legibles por máquina universal. |
| **EIP-712** | Mecanismo de firma compatible para verificación criptográfica del documento completo. |
| **EIP-7212** | Precompilado P-256 nativo de Ethereum (Pectra, 2025). Permite verificar on-chain firmas de Passkeys/WebAuthn, lo que en el protocolo BindAgt habilita el uso de Passkeys como `controlKey` sin custodia centralizada. AGT-9303 es agnóstico al `keyType` del emisor. |

---

## 10. Extensiones

Los emisores pueden añadir campos dentro de los bloques bajo la clave `extensions`:

```json
"identity": {
  "agent_id": "agt://apple.com/siri",
  "protocol": "AGT-9303:1.2",
  "issuer": "bindagt.com",
  "domain": "apple.com",
  "agent_path": "siri",
  "agent_type": "public",
  "registered_at": 1748908234,
  "extensions": {
    "bindagt:v1": {
      "framework": "LangChain",
      "operator": "apple-inc"
    }
  }
}
```

**Reglas para extensiones:**
- Siempre bajo la clave `extensions`, nunca en el nivel raíz del bloque.
- Identificadas con el formato `emisor:versión`.
- Los consumidores que no reconocen una extensión la ignoran sin error.
- Nunca se añaden campos de reputación ni puntuaciones, ni en el core ni en extensiones.

---

## 11. Versionado

AGT-9303 sigue semver. El campo `protocol` incluye la versión mayor y menor.

| Versión | Campo `protocol` | Compatibilidad |
|---|---|---|
| 1.0.x | `"AGT-9303:1.0"` | — |
| 1.1.x | `"AGT-9303:1.1"` | Retrocompatible con 1.0 (campo `issuer_address` añadido como opcional para BindAgt, obligatorio para terceros) |
| 1.2.x | `"AGT-9303:1.2"` | Retrocompatible con 1.1 (estado `transfer_pending` añadido a los valores válidos de `domain_status`) |
| 1.3.x | `"AGT-9303:1.3"` | Retrocompatible con 1.2 (tipo `"ephemeral"` añadido a `agent_type`; campos `expires_at`, `delegation_sig`, `scope` añadidos a `verification` exclusivamente para ese tipo; receptores que no reconocen `"ephemeral"` deben rechazarlo) |
| 1.4.x | `"AGT-9303:1.4"` | Retrocompatible con 1.3 (soporte IDN: `agent_id` y `domain` en Punycode canónico; representación Unicode entre paréntesis como display únicamente) |
| 2.0.0 | `"AGT-9303:2.0"` | Potencialmente breaking |

Los consumidores deben verificar el campo `protocol` antes de procesar el documento. Un consumidor de v1.2 que reciba un documento v1.3 con `agent_type: "ephemeral"` debe rechazarlo — comportamiento seguro por defecto ante tipo desconocido.

---

## 12. Implementación de referencia

**BindAgt** (`bindagt.com`) es la implementación de referencia de AGT-9303.

- Repositorio: github.com/bindagt/bindagt
- Endpoint de verificación: `api.bindagt.com/v1/verify/{onchain_hash}`
- Contrato Maestro: Ethereum **mainnet**, desplegado y verificado — [`0x680db4533ef1fdc99bfedd441351d56012e0e7c9`](https://etherscan.io/address/0x680db4533ef1fdc99bfedd441351d56012e0e7c9)
- Anclaje de agentes: directamente en Ethereum L1 vía oracle, sin capas L2 intermedias.

El uso de BindAgt no es obligatorio para adoptar AGT-9303. Cualquier sistema que verifique dominios DNS y ancle hashes en Ethereum L1 puede emitir documentos AGT-9303 válidos.

---

## 13. Hoja de ruta

| Versión | Qué añade |
|---|---|
| **1.0** | Core: bloques `identity` y `verification`. Formato `agt://`. Estados de dominio. Agentes public/private. |
| **1.1** | Campo `issuer_address` en bloque `verification`. Trazabilidad del oracle emisor. Verificación sin intermediarios via `isAuthorizedOracle()`. |
| **1.2** | Estado `transfer_pending` añadido. Refleja el Time-Lock de 72h del protocolo BindAgt. Los agentes siguen siendo válidos durante esta ventana. |
| **1.3** | Tipo `"ephemeral"` en `agent_type` — *especificado; no implementado en la implementación de referencia v1 (ver §4.4)*. Agentes efímeros off-chain derivados criptográficamente de un padre en L1. Campos `expires_at`, `delegation_sig`, `scope` en `verification`. Escala de TTL recomendado por nivel de riesgo. |
| **1.4.1** | **Inmutabilidad `agent_type` en v1**: el tipo (public/private/ephemeral) se define al anclar (`anchorAgent`) y no puede cambiarse. Para cambiar tipo, crear nuevo agente. |
| **1.5** | Firma criptográfica del documento completo por el emisor (EIP-712). |
| **1.6** | Soporte de subdominios como raíz (post-v1, con reglas estrictas). |
| **2.0** | Esquema de delegación entre agentes: un agente puede actuar en nombre de otro con trazabilidad completa. |

---

**FIN DEL ESTÁNDAR AGT-9303 v1.4.1**

*Este documento es un draft abierto. Cualquier sistema puede adoptarlo, implementarlo o proponer cambios abriendo un issue en el repositorio canónico: github.com/bindagt/bindagt. Referencias a specs de implementación: `BindAgt_Documento_Maestro.md` v2.3, `Smart_Contract_L1_Spec.md` v1.7, `Oracle_Spec.md` v0.10, `Architecture_Infra.md` v0.9, `DX_Spec.md` v0.11, `API_Spec.md` v0.7.*
