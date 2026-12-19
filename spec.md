# Perpetual Care

A hospital management game about designing functional rooms, furnishing them, hiring staff and managing patient care. Patients use real routes through the hospital, receive diagnoses and prescribed treatments, and affect income, queues and reputation. Existing room, equipment, staffing, research and management rules remain defined by the simulation modules and README.

<!-- display-localization:start -->

### Display language

Authored UI text, canvas labels, selector options and composed messages resolve through the packaged string catalog. Message keys are stable hashes, so long story passages fit the runtime’s string-key limit. Display translation preserves simulation and protocol values, interpolated player names and entered text. The source English catalog is shipped; additional languages are available only when their entire catalog has validated translations.

The language panel opens with F3, saves the player’s choice and offers Automatic to follow the account or device language. Packaged script fonts apply to both native and browser text.

<!-- display-localization:end -->

<!-- regional-localization:start -->

### Regional interface languages

The string tables include complete regional variants for `en-SG`, `en-HK`, `en-BQ`, `fr-BE`, `de-BE`, `de-BR`, `es-CO`, `de-IT`, `fr-IT`, `es-CL`, `es-AR`, `es-EC`. These reuse the corresponding existing translations in their language family. The runtime can resolve the exact regional tag. Language selection is available from the game’s Options panel or F3 and is saved per player in `ui.language`. Changes apply during play. Additional national, regional and indigenous language packs are only shipped once every English message has a translation with intact placeholders and markup. Complete additional language tables: `nl-BE`, `nl-NL`, `ja-JP`, `zh-SG`, `ms-SG`, `ta-SG`, `zh-HK`, `yue-HK`, `fi-FI`, `sv-FI`, `ru-FI`, `et-EE`, `ru-EE`, `id-ID`, `vi-VN`, `da-DE`, `lb-BE`, `co-FR`, `eu-FR`, `ca-FR`, `oc-FR`, `sl-IT`, `fur-IT`, `ca-IT`, `oc-IT`, `ca-ES`, `eu-ES`, `gl-ES`, `su-ID`, `bew-ID`, `km-VN`.

<!-- regional-localization:end -->

### Insurer referrals

The management desk offers one insurer at a time. Pharmacy and Ward plans attract different fictional patient conditions. Covered treatments pay a supplement, tied to the patient's plan on arrival. Switching plans leaves current patients and emergency referrals unchanged.

### Prices per treatment

The Policies tab sets each charging department's treatment price at 80%, 100%, 125% or 150% of the standard tariff. The price multiplies the hospital-wide fee policy. Patients waiting for a department priced above standard lose patience faster, and below standard slower; other queues are unaffected. Prices persist in saves, and older saves default to 100%.

### Campaign hospitals

The Campaign desk tracks three progressive sites: **St. Margin Hospital**, **Harbor Challenge Clinic** (a short timed challenge requiring 12 cures, 60 reputation, and at most 2 losses before Day 4), and **Summit General** (requiring 45 cures, 75 reputation, an upper-storey room, and an annual happiness award). Completing a site unlocks the next site and persists campaign progress and saved prefabs across sites.

### Stairs, lifts and a second storey

Placing a Staircase or Patient lift on the ground floor opens an upper storey (`2F`) above the lobby. Wards and clinics (excluding the ground-only Ambulance bay) can be constructed and furnished on `2F` using the `1F`/`2F` floor switcher. Staff and patients route across floors through clear connector landings, with lifts traversing faster than stairs.

### Laboratory queue and hard-case steering

A staffed **Pathology lab** equipped with Lab benches processes a sample queue separately from diagnostic scanners; each completed sample earns a pathology fee and raises the patient's diagnostic confidence by 14%. Flagged **hard cases** appear in the patient inspector with manual examination buttons (**GP follow-up**, **Lab sample**, and **Diagnostic scan**) so the player can direct each test individually before treatment.

### Room prefabs

Any furnished room can be saved as a prefab capturing its footprint, door side, ward theme and relative furnishings. Saved prefabs appear in the Rooms catalogue and stamp a complete furnished room in one step for the combined construction and equipment cost.

### Ambulance bay, ailment machine and surge days

An **Ambulance bay** with a Stretcher dock receives timed urgent arrivals when a clear corridor links the bay to clinics, paying a $650 bonus and reputation for timely cures and penalising reputation if the bay is blocked. **Bureaucratic blues** requires a dedicated **Decompression pod** inside a Psychiatry room in addition to standard psychiatry furnishings. Periodic **surge days** accelerate arrivals and crowd reception unless a staffed **Isolation bay** with an Isolation screen diverts and cures surge patients directly.

### Boredom, annual happiness award, hospitality and themed wards

Waiting patients accumulate boredom, which extra nearby decor, benches, cafés and gift counters reduce; high boredom drains patience faster and lowers discharge happiness. Every five days, the **Annual happiness award** checks hospital happiness (78%+) and reputation (65+) independently of star ratings, granting a $4,000 prize and reputation bonus. **Hospitality staff** run **Hospital cafés** (seating visitors for refreshments without litter) and **Gift counters** (selling cards and flowers to lift boredom and reputation). **Themed wards** (Botanical, Calm coastal, Heritage cream) repaint ward floors, carpets and walls and grant extra reputation and satisfaction when matched to the patients treated there.

### Outreach teams

The Outreach desk dispatches available staff off-site on timed missions: a caretaker **Supply run** returning with medicines, linen and sterile kits, or a doctor-and-nurse **Community difficult case** returning with a cash grant, reputation, cure credit and staff experience. Spare staff cover departed employees' rooms until they return.

## Engine 1.72.0

Browser play uses StarHermit 1.72.0, with Auto and Custom graphics settings controlling the hospital's effects and render resolution. Automatic ray-traced shadows are enabled on supported Vulkan devices, with mapped-shadow fallbacks elsewhere. Packaging creates block-compressed runtime textures and compressed glTF copies, retaining original image fallbacks.

Browser rendering uses the engine's asynchronous pipeline creation so newly encountered materials do not stall the page. Native play retains the engine's synchronous pipeline behavior. Higher graphics tiers use native object motion blur for staff, patients and deliveries while camera movement stays sharp; the runtime's Motion blur and Reduce motion preferences remain authoritative.

On engine 1.53.0 and later, browser play through WebGL 2 compiles a frame's shader programs together and holds that frame until they are linked, blends skinned meshes in one pass, reuses the window pass's depth, and uses a hardware WebGL 2 context when WebGPU's adapter is software.

On engine 1.55.0 (host API minor 55), slow devices get the engine's resolution and quality budget at the lowest graphics levels.

The game pins host API minor 71 and chooses anti-aliasing per graphics level (off, FXAA or SMAA), so vendor upscalers stay out of the picture.
