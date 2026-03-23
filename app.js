document.addEventListener('alpine:init', () => {

    const CAT_ADVERT_SERVICE = 0xaf30;
    const CAT_PRINT_SERVICE = 0xae30;
    const CAT_PRINT_TX_CHARACTERISTIC = 0xae01;
    const CAT_PRINT_RX_CHARACTERISTIC = 0xae02;

    Alpine.data('app', () => ({
        device: null,
        server: null,
        printer: null,
        supportsBluetooth: false,
        modules: [],
        _nextId: 1,

        async init() {
            if (!navigator.bluetooth) return;
            this.supportsBluetooth = await navigator.bluetooth.getAvailability();
        },

        // ── Module management ────────────────────────────────────────────────

        addModule(type) {
            const base = { id: this._nextId++, type, canvas: null };
            if (type === 'draw')  this.modules.push({ ...base, height: 150, brushSize: 2, isDrawing: false });
            if (type === 'text')  this.modules.push({ ...base, text: '', fontFamily: 'sans-serif', fontSize: 20, fontWeight: 'normal', align: 'left' });
            if (type === 'image') this.modules.push({ ...base, dither: true, invert: false, _src: null });
        },

        removeModule(index) {
            this.modules.splice(index, 1);
        },

        moveUp(index) {
            if (index <= 0) return;
            const item = this.modules.splice(index, 1)[0];
            this.modules.splice(index - 1, 0, item);
            // Text and image modules re-render from stored data after DOM update.
            // Draw modules rely on Alpine's keyed (:key) DOM reuse to preserve canvas pixels.
            this.$nextTick(() => {
                for (const m of this.modules) {
                    if (m.type === 'text') this.renderText(m);
                    if (m.type === 'image' && m._src) this._applyImage(m);
                }
            });
        },

        moveDown(index) {
            if (index >= this.modules.length - 1) return;
            const item = this.modules.splice(index, 1)[0];
            this.modules.splice(index + 1, 0, item);
            this.$nextTick(() => {
                for (const m of this.modules) {
                    if (m.type === 'text') this.renderText(m);
                    if (m.type === 'image' && m._src) this._applyImage(m);
                }
            });
        },

        // ── Draw module ──────────────────────────────────────────────────────

        initDrawCanvas(module, canvas) {
            module.canvas = canvas;
            canvas.width = 384;
            canvas.height = module.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            this._applyBrush(ctx, module);
        },

        resizeDrawCanvas(module, newHeight) {
            const canvas = module.canvas;
            if (!canvas) return;
            const tmp = document.createElement('canvas');
            tmp.width = canvas.width;
            tmp.height = canvas.height;
            tmp.getContext('2d').drawImage(canvas, 0, 0);
            module.height = newHeight;
            canvas.height = newHeight;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            this._applyBrush(ctx, module);
            ctx.drawImage(tmp, 0, 0);
        },

        _applyBrush(ctx, module) {
            ctx.lineWidth = module.brushSize;
            ctx.strokeStyle = 'black';
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
        },

        setBrushSize(module, size) {
            module.brushSize = size;
            if (module.canvas) this._applyBrush(module.canvas.getContext('2d'), module);
        },

        clearDrawCanvas(module) {
            const canvas = module.canvas;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        },

        startDrawing(event, module) {
            event.preventDefault();
            module.isDrawing = true;
            const canvas = module.canvas;
            const ctx = canvas.getContext('2d');
            this._applyBrush(ctx, module);
            const scale = canvas.width / canvas.getBoundingClientRect().width;
            ctx.beginPath();
            ctx.moveTo(event.offsetX * scale, event.offsetY * scale);
        },

        stopDrawing(event, module) {
            module.isDrawing = false;
        },

        draw(event, module) {
            if (!module.isDrawing) return;
            event.preventDefault();
            const canvas = module.canvas;
            const ctx = canvas.getContext('2d');
            const scale = canvas.width / canvas.getBoundingClientRect().width;
            ctx.lineTo(event.offsetX * scale, event.offsetY * scale);
            ctx.stroke();
        },

        // ── Text module ──────────────────────────────────────────────────────

        initTextCanvas(module, canvas) {
            module.canvas = canvas;
            canvas.width = 384;
            canvas.height = 50;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, 384, 50);
        },

        async renderText(module) {
            const canvas = module.canvas;
            if (!canvas) return;

            const W = 384, pad = 8;
            const fontSize = Math.max(8, Math.min(72, module.fontSize || 20));
            const font = `${module.fontWeight || 'normal'} ${fontSize}px ${module.fontFamily || 'sans-serif'}`;

            try { await document.fonts.load(font); } catch (e) { /* system font, ignore */ }
            const lineH = fontSize * 1.4;

            // Measure on a temporary canvas to avoid affecting canvas state before resize
            const tmpCtx = document.createElement('canvas').getContext('2d');
            tmpCtx.font = font;
            const lines = [];
            for (const para of (module.text || '').split('\n')) {
                if (!para) { lines.push(''); continue; }
                let cur = '';
                for (const word of para.split(' ')) {
                    const test = cur ? cur + ' ' + word : word;
                    if (tmpCtx.measureText(test).width > W - pad * 2 && cur) {
                        lines.push(cur);
                        cur = word;
                    } else {
                        cur = test;
                    }
                }
                lines.push(cur);
            }

            const totalH = Math.min(1024, Math.ceil((lines.length - 1) * lineH + fontSize + pad * 2));
            canvas.width = W;
            canvas.height = totalH;

            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, W, totalH);
            ctx.font = font;  // must re-set after canvas resize clears state
            ctx.fillStyle = 'black';
            ctx.textBaseline = 'top';
            ctx.textAlign = module.align || 'left';
            const x = module.align === 'center' ? W / 2
                     : module.align === 'right'  ? W - pad
                     : pad;
            lines.forEach((line, i) => ctx.fillText(line, x, pad + i * lineH));
        },

        // ── Image module ─────────────────────────────────────────────────────

        initImageCanvas(module, canvas) {
            module.canvas = canvas;
            canvas.width = 0;
            canvas.height = 0;
        },

        loadImage(event, module) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                module._src = e.target.result;
                this._applyImage(module);
            };
            reader.readAsDataURL(file);
        },

        rerenderImage(module) {
            if (module._src) this._applyImage(module);
        },

        _applyImage(module) {
            const img = new Image();
            img.onload = () => {
                const canvas = module.canvas;
                if (!canvas) return;
                const W = 384;
                const H = Math.round((img.naturalHeight / img.naturalWidth) * W);
                canvas.width = W;
                canvas.height = H;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, W, H);
                module.dither ? floydSteinberg(ctx, W, H) : applyThreshold(ctx, W, H);
                if (module.invert) applyInvert(ctx, W, H);
            };
            img.src = module._src;
        },

        // ── Print ────────────────────────────────────────────────────────────

        async printAll() {
            if (!this.printer) return;
            const canvases = this.modules.map(m => m.canvas).filter(c => c && c.width > 0 && c.height > 0);
            if (!canvases.length) return;
            await this.printer.bitmap(combineCanvases(canvases, 384));
        },

        // ── BLE connection ───────────────────────────────────────────────────

        async connect() {
            if (!this.device) {
                try {
                    if (navigator.bluetooth.getDevices) {
                        const devices = await navigator.bluetooth.getDevices();
                        if (devices.length > 0) {
                            console.log('Found previously granted devices:', devices);
                            this.device = devices[0];
                        }
                    }
                } catch (e) { console.log('getDevices error:', e); }

                if (!this.device) {
                    try {
                        this.device = await navigator.bluetooth.requestDevice({
                            filters: [{ services: [CAT_ADVERT_SERVICE] }],
                            optionalServices: [CAT_PRINT_SERVICE],
                        });
                    } catch (e) { console.error('requestDevice error:', e); }
                }

                if (this.device) {
                    this.device.addEventListener('gattserverdisconnected', () => {
                        console.log('Device disconnected');
                        this.server = null;
                        this.printer = null;
                    });
                }
            }

            if (this.device && !this.server) {
                try {
                    const server = await this.device.gatt.connect();
                    console.log('Connected to GATT server:', server);
                    this.server = server;

                    const service = await server.getPrimaryService(CAT_PRINT_SERVICE);
                    const [tx, rx] = await Promise.all([
                        service.getCharacteristic(CAT_PRINT_TX_CHARACTERISTIC),
                        service.getCharacteristic(CAT_PRINT_RX_CHARACTERISTIC),
                    ]);

                    this.printer = new Printer(this.device, this.server, tx, rx);
                    rx.addEventListener('characteristicvaluechanged', e => {
                        this.printer.handleIncomingData(new Uint8Array(e.target.value.buffer));
                    });
                    await rx.startNotifications();
                    await this.printer.prepare();
                } catch (e) {
                    console.error('Connection error:', e);
                    if (this.server) this.server.disconnect();
                    this.server = null;
                    this.printer = null;
                }
            }
        },

        async disconnect() {
            if (this.server) {
                if (this.printer) await this.printer.finish();
                this.server.disconnect();
                // gattserverdisconnected callback handles state reset
            }
        },
    }));
});
