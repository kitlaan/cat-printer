document.addEventListener('alpine:init', () => {

    // Cat Printer BLE Service/Characteristic UUIDs
    const CAT_ADVERT_SERVICE = 0xaf30;
    const CAT_PRINT_SERVICE = 0xae30;
    const CAT_PRINT_TX_CHARACTERISTIC = 0xae01;
    const CAT_PRINT_RX_CHARACTERISTIC = 0xae02;

    Alpine.data('app', () => ({
        device: null,
        server: null,
        printer: null,

        isDrawing: false,

        startDrawing(event) {
            this.isDrawing = true;

            const canvas = this.$refs.canvas;
            const ctx = canvas.getContext('2d');

            ctx.moveTo(event.offsetX, event.offsetY);
        },
        stopDrawing(event) {
            this.isDrawing = false;
        },
        draw(event) {
            if (this.isDrawing) {
                const canvas = this.$refs.canvas;
                const ctx = canvas.getContext('2d');

                ctx.lineTo(event.offsetX, event.offsetY);
                ctx.stroke();
            }
        },

        // TODO: move all this into the Printer class?

        async supportsBluetooth() {
            if (!navigator.bluetooth) {
                return false;
            }

            return await navigator.bluetooth.getAvailability();
        },

        async connect() {
            if (!this.device) {
                try {
                    if (navigator.bluetooth.getDevices) {
                        const devices = await navigator.bluetooth.getDevices();
                        if (devices.length > 0) {
                            // There should only be one...
                            console.log('Found previously granted devices:', devices);
                            this.device = devices[0];
                        }
                    }
                }
                catch (error) {
                    console.log('Error during getDevices:', error);
                }
                if (!this.device) {
                    try {
                        console.log('Searching for device...');
                        const device = await navigator.bluetooth.requestDevice({
                            filters: [
                                { services: [ CAT_ADVERT_SERVICE ] },
                            ],
                            optionalServices: [ CAT_PRINT_SERVICE ],
                        });

                        console.log('Device found:', device);
                        this.device = device;
                    }
                    catch (error) {
                        console.error('Error during device discovery:', error);
                    }
                }
                if (this.device) {
                    this.onDeviceDisconnected = () => {
                        console.log('Device disconnected');
                        this.server = null;
                        this.printer = null;
                    };

                    this.device.addEventListener('gattserverdisconnected', this.onDeviceDisconnected);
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
                        service.getCharacteristic(CAT_PRINT_RX_CHARACTERISTIC)
                    ]);

                    this.printer = new Printer(this.device, this.server, tx, rx);

                    this.onMessage = (event) => {
                        const data = event.target.value;
                        const message = new Uint8Array(data.buffer);
                        this.printer.handleIncomingData(message);
                    };

                    rx.addEventListener('characteristicvaluechanged', this.onMessage);
                    await rx.startNotifications();
                    console.log('Notifications started on RX characteristic.');

                    this.printer.prepare();
                } catch (error) {
                    console.error('Error during device connection:', error);
                    if (this.server) {
                        this.server.disconnect();
                    }
                    this.server = null;
                    this.printer = null;
                }
            }
        },

        async disconnect() {
            if (this.server) {
                console.log('Disconnecting from device...');
                if (this.printer) {
                    this.printer.finish();
                }
                this.server.disconnect();
                // callback will handle state update
            }
        },
    }));
});
