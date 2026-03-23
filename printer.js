
function crc8(data) {
    const crc8_table = [
        0x00, 0x07, 0x0e, 0x09, 0x1c, 0x1b, 0x12, 0x15, 0x38, 0x3f, 0x36, 0x31, 0x24, 0x23, 0x2a, 0x2d,
        0x70, 0x77, 0x7e, 0x79, 0x6c, 0x6b, 0x62, 0x65, 0x48, 0x4f, 0x46, 0x41, 0x54, 0x53, 0x5a, 0x5d,
        0xe0, 0xe7, 0xee, 0xe9, 0xfc, 0xfb, 0xf2, 0xf5, 0xd8, 0xdf, 0xd6, 0xd1, 0xc4, 0xc3, 0xca, 0xcd,
        0x90, 0x97, 0x9e, 0x99, 0x8c, 0x8b, 0x82, 0x85, 0xa8, 0xaf, 0xa6, 0xa1, 0xb4, 0xb3, 0xba, 0xbd,
        0xc7, 0xc0, 0xc9, 0xce, 0xdb, 0xdc, 0xd5, 0xd2, 0xff, 0xf8, 0xf1, 0xf6, 0xe3, 0xe4, 0xed, 0xea,
        0xb7, 0xb0, 0xb9, 0xbe, 0xab, 0xac, 0xa5, 0xa2, 0x8f, 0x88, 0x81, 0x86, 0x93, 0x94, 0x9d, 0x9a,
        0x27, 0x20, 0x29, 0x2e, 0x3b, 0x3c, 0x35, 0x32, 0x1f, 0x18, 0x11, 0x16, 0x03, 0x04, 0x0d, 0x0a,
        0x57, 0x50, 0x59, 0x5e, 0x4b, 0x4c, 0x45, 0x42, 0x6f, 0x68, 0x61, 0x66, 0x73, 0x74, 0x7d, 0x7a,
        0x89, 0x8e, 0x87, 0x80, 0x95, 0x92, 0x9b, 0x9c, 0xb1, 0xb6, 0xbf, 0xb8, 0xad, 0xaa, 0xa3, 0xa4,
        0xf9, 0xfe, 0xf7, 0xf0, 0xe5, 0xe2, 0xeb, 0xec, 0xc1, 0xc6, 0xcf, 0xc8, 0xdd, 0xda, 0xd3, 0xd4,
        0x69, 0x6e, 0x67, 0x60, 0x75, 0x72, 0x7b, 0x7c, 0x51, 0x56, 0x5f, 0x58, 0x4d, 0x4a, 0x43, 0x44,
        0x19, 0x1e, 0x17, 0x10, 0x05, 0x02, 0x0b, 0x0c, 0x21, 0x26, 0x2f, 0x28, 0x3d, 0x3a, 0x33, 0x34,
        0x4e, 0x49, 0x40, 0x47, 0x52, 0x55, 0x5c, 0x5b, 0x76, 0x71, 0x78, 0x7f, 0x6a, 0x6d, 0x64, 0x63,
        0x3e, 0x39, 0x30, 0x37, 0x22, 0x25, 0x2c, 0x2b, 0x06, 0x01, 0x08, 0x0f, 0x1a, 0x1d, 0x14, 0x13,
        0xae, 0xa9, 0xa0, 0xa7, 0xb2, 0xb5, 0xbc, 0xbb, 0x96, 0x91, 0x98, 0x9f, 0x8a, 0x8d, 0x84, 0x83,
        0xde, 0xd9, 0xd0, 0xd7, 0xc2, 0xc5, 0xcc, 0xcb, 0xe6, 0xe1, 0xe8, 0xef, 0xfa, 0xfd, 0xf4, 0xf3,
    ];

    let crc = 0;
    for (const byte of data) {
        crc = crc8_table[(crc ^ byte) & 0xff];
    }
    return crc & 0xff;
}

function reverseBits(i) {
    i = ((i & 0b10101010) >> 1) | ((i & 0b01010101) << 1);
    i = ((i & 0b11001100) >> 2) | ((i & 0b00110011) << 2);
    return ((i & 0b11110000) >> 4) | ((i & 0b00001111) << 4);
}

function bytes(i, length = 1, big_endian = false) {
    const result = new Uint8Array(length);
    let p = 0;
    while (i !== 0) {
        result[p] = i & 0xff;
        i >>= 8;
        ++p;
    }
    if (big_endian) {
        result.reverse();
    }
    return result;
}

function floydSteinberg(ctx, width, height) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const gray = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
        gray[i] = 0.299 * data[i*4] + 0.587 * data[i*4+1] + 0.114 * data[i*4+2];
    }
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            const old = gray[idx];
            const nv = old < 128 ? 0 : 255;
            const err = old - nv;
            gray[idx] = nv;
            if (x + 1 < width)              gray[idx + 1]         += err * 7 / 16;
            if (y + 1 < height) {
                if (x > 0)                  gray[idx + width - 1] += err * 3 / 16;
                                            gray[idx + width]     += err * 5 / 16;
                if (x + 1 < width)          gray[idx + width + 1] += err * 1 / 16;
            }
        }
    }
    for (let i = 0; i < width * height; i++) {
        const v = gray[i] < 128 ? 0 : 255;
        data[i*4] = data[i*4+1] = data[i*4+2] = v;
        data[i*4+3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
}

function applyThreshold(ctx, width, height) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const v = (0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2]) < 128 ? 0 : 255;
        data[i] = data[i+1] = data[i+2] = v;
        data[i+3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
}

function applyInvert(ctx, width, height) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i+1] = 255 - data[i+1];
        data[i+2] = 255 - data[i+2];
    }
    ctx.putImageData(imageData, 0, 0);
}

function combineCanvases(canvases, width) {
    const totalHeight = canvases.reduce((h, c) => h + c.height, 0);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = totalHeight;
    const ctx = out.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, width, totalHeight);
    let y = 0;
    for (const c of canvases) {
        ctx.drawImage(c, 0, y, width, c.height);
        y += c.height;
    }
    return out;
}

function canvasToBitmap(canvas, maxWidth) {
    // TODO: if wider than maxWidth, then scale down. if smaller than maxWidth, pad with zeros

    // resize image by drawing the original canvas into a temporary of the proper size
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = maxWidth;
    tempCanvas.height = Math.round((canvas.height / canvas.width) * maxWidth);
    tempCtx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);

    // extract image data and convert to packed 1-bit-per-pixel rows
    const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const rows = [];
    for (let y = 0; y < imageData.height; y++) {
        const bytesPerRow = Math.ceil(imageData.width / 8);
        const row = new Uint8Array(bytesPerRow);

        for (let x = 0; x < imageData.width; x++) {
            const pixelIndex = (y * imageData.width + x) * 4;
            const r = imageData.data[pixelIndex + 0];
            const g = imageData.data[pixelIndex + 1];
            const b = imageData.data[pixelIndex + 2];
            const a = imageData.data[pixelIndex + 3];

            if (a === 0) {
                // Transparent pixel, treat as white
                continue;
            }

            // Convert to grayscale and threshold to 1-bit
            // Remember to invert the bit for printing
            const grayscale = (0.299 * r + 0.587 * g + 0.114 * b);
            const bit = grayscale < 127 ? 1 : 0;

            // Pack bits into bytes
            const byteIndex = Math.floor(x / 8);
            const bitIndex = 7 - (x % 8);
            row[byteIndex] |= (bit << bitIndex);
        }
        rows.push(row);
    }

    return rows;
}

class Printer {
    static #Width = 384;

    /**
     * 
     * @param {BluetoothDevice} device
     * @param {BluetoothRemoteGATTServer} server
     * @param {BluetoothRemoteGATTCharacteristic} tx
     * @param {BluetoothRemoteGATTCharacteristic} rx
     */
    constructor(device, server, tx, rx) {
        console.log('Printer instance created with server:', server);
        this.device = device;
        this.server = server;
        this.tx = tx;
        this.rx = rx;

        this.state = {
            has_paper: null,
        };
    }

    // Call this before doing any printing
    async prepare() {
        console.log('Preparing printer...', this);
        await this.send(Printer.#GetDeviceState());
        console.log('Setting DPI (0x33) and starting lattice mode...');
        await this.send(Printer.#SetDpi(0x33));
        await this.send(Printer.#StartLattice());
    }

    // Call this after finishing, before disconnect
    async finish() {
        await this.send(Printer.#EndLattice());
        await this.send(Printer.#GetDeviceState());
    }

    async queryState() {
        await this.send(Printer.#GetDeviceState());
    }

    async feedPaper(lines) {
        if (lines === 0) {
            return;
        }

        const fn = lines > 0 ? Printer.#FeedPaper : Printer.#RetractPaper;
        lines = Math.abs(lines);

        let cmds = [];

        cmds.push(Printer.#SetSpeed(0x19));
        while (lines > 0) {
            const to_feed = Math.min(lines, 0xFF);
            cmds.push(fn(to_feed));
            lines -= to_feed;
        }

        // TODO: example of multi-command send, which enforces sequential (non-interleave)
        await this.send(cmds);
    }

    async bitmap(canvas, text_mode = false) {
        console.assert(text_mode === true || text_mode === false, 'bitmap: invalid mode value: ', text_mode);

        var image;
        if (canvas instanceof HTMLCanvasElement) {
            image = canvasToBitmap(canvas, Printer.#Width);
        }

        if (image && image.length > 0) {
            await this.send(Printer.#SetEnergy(12000));
            await this.send(Printer.#SetDrawingMode(text_mode ? 0x01 : 0x00));
            await this.send(Printer.#SetSpeed(0x23));
            for (const line of image) {
                await this.send(Printer.#Bitmap(line.map(b => reverseBits(b))));
            }
        }
    }

    // TODO: do we want a pre-canned feedPaper that knows how much to clear the cutter?
    // TODO: multi command transmits... queue?
    // TODO: maybe a background task to do writes?

    async send(data) {
        // TODO: this returns a promise; we should probably await it or something
        // if we're queuing commands, definitely
        if (Array.isArray(data)) {
            for (const cmd of data) {
                await this.tx.writeValueWithoutResponse(cmd);
            }
        }
        else {
            await this.tx.writeValueWithoutResponse(data);
        }
    }

    handleIncomingData(data) {
        console.debug('Printer RX:', data);

        // Device State Response
        if (data[2] === 0xA3) {
            const state = data[6];

            this.state.has_paper = (state & 0x01) === 0;

            // Reverse engineering notes have, but I've never seen these:
            // cover_open = (state & 0x02) !== 0;
            // overheat = (state & 0x04) !== 0;
            // low_power = (state & 0x08) !== 0;
            // paused = (state & 0x10) !== 0;
            // busy = (state & 0x80) !== 0;

            console.log('Printer state updated:', this.state);
        }
    }

    static #MTU = 60;

    static #Command = {
        UpdateDevice: 0xa9,
    }

    static #MakePacket(cmd, payload) {
        console.assert(cmd >= 0x00 && cmd <= 0xFF, 'MakePacket: cmd out of range: ', cmd);
        console.assert(payload instanceof Uint8Array, 'MakePacket: payload is not Uint8Array: ', payload);
        return new Uint8Array([
            0x51, 0x78, // magic numbers
            cmd, 0x00, // command (2-byte LE). we only use 1-byte commands, so high byte is always 0
            payload.length & 0xff, payload.length >> 8, // data length (2-byte LE)
            ...payload, // data payload itself (variable-byte)
            crc8(payload), // CRC-8 of data payload (1-byte)
            0xff // end byte
        ]);
    }

    // Command: 0xA0
    // Payload: 2-byte; number of lines to retract
    static #RetractPaper(lines) {
        console.assert(lines >= 0 && lines <= 0xFFFF, 'RetractPaper: lines out of range: ', lines);
        return Printer.#MakePacket(0xA0, bytes(lines, 2));
    }

    // Command: 0xA1
    // Payload: 2-byte; number of lines to feed
    static #FeedPaper(lines) {
        console.assert(lines >= 0 && lines <= 0xFFFF, 'FeedPaper: lines out of range: ', lines);
        return Printer.#MakePacket(0xA1, bytes(lines, 2));
    }

    // Command: 0xA2
    // Payload: variable-length; 1-bit per pixel packed
    static #Bitmap(data) {
        console.assert(data instanceof Uint8Array, 'Bitmap: data is not Uint8Array: ', data);
        return Printer.#MakePacket(0xA2, data);
    }

    // Command: 0xA3
    // Payload: 1-byte magic constant
    static #GetDeviceState() {
        return Printer.#MakePacket(0xA3, bytes(0x00));
    }

    // Command: 0xA4
    // Payload: 1-byte; ???
    //
    // Notes: MX05 emperically show no difference sending different values here.
    // Everyone should just use 0x33 (gb01print's magic value) until otherwise proven.
    static #SetDpi(dpi) {
        console.assert(dpi === 0x33, 'SetDpi: unsupported dpi value: ', dpi);
        return Printer.#MakePacket(0xA4, bytes(dpi, 1));
    }

    // Command: 0xA6
    // Payload: 11-byte magic constant
    static #StartLattice() {
        return Printer.#MakePacket(
            0xA6,
            new Uint8Array([0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c])
        );
    }

    // Command: 0xA6
    // Payload: 11-byte magic constant
    static #EndLattice() {
        return Printer.#MakePacket(
            0xA6,
            new Uint8Array([0xaa, 0x55, 0x17, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x17])
        );
    }

    // Command: 0xA8
    // Payload: 1-byte magic constant
    static #GetDeviceInfo() {
        return Printer.#MakePacket(0xA8, bytes(0x00));
    }

    // Command: 0xAF
    // Payload: 2-byte; 0x0001 - 0xFFFF (higher is darker)
    //
    // Notes: MX05 doesn't show appreciable difference between energy values;
    // possibly 2 settings: darkish (0x0100-0xFF00) versus lightish (0x0000-0x00FF)
    static #SetEnergy(energy) {
        console.assert(energy >= 0x0001 && energy <= 0xFFFF, 'SetEnergy: energy out of range: ', energy);
        return Printer.#MakePacket(0xAF, bytes(energy, 2));
    }

    // Command: 0xBD
    // Payload: 1-byte constant
    //  * 0x19 for feeding blank
    //  * 0x23 for image
    static #SetSpeed(speed) {
        console.assert(speed === 0x19 || speed === 0x23, 'SetSpeed: invalid speed value: ', speed);
        return Printer.#MakePacket(0xBD, bytes(speed, 1));
    }

    // Command: 0xBE
    // Payload: 1-byte constant
    //  * 0x00 for image (uses energy value?)
    //  * 0x01 for text (forces max energy?)
    static #SetDrawingMode(mode) {
        console.assert(mode === 0x00, 'SetDrawingMode: invalid mode value: ', mode);
        // TODO: when do we use text mode?
        return Printer.#MakePacket(0xBE, bytes(mode, 1));
    }
};
