import { SystemConfig } from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';

declare const window: any;

class GapiService {
    private gapi: any = null;
    private tokenClient: any = null;
    private user: { email: string; name: string } | null = null;
    private config: Pick<SystemConfig, 'googleApiKey' | 'googleClientId'> | null = null;
    private isGapiReady: boolean = false;
    private isGisReady: boolean = false;
    
    constructor() {
        this.loadGapiScript();
    }

    private loadGapiScript() {
        const script = document.createElement('script');
        script.src = 'https://apis.google.com/js/api.js';
        script.onload = () => {
            window.gapi.load('client', () => {
                this.gapi = window.gapi;
                this.isGapiReady = true;
                logService.log(LogLevel.INFO, 'Google API client loaded.');
            });
        };
        document.body.appendChild(script);
        
        // GIS is loaded from index.html, we just need to wait for it
        const checkGis = setInterval(() => {
            if (window.google) {
                this.isGisReady = true;
                logService.log(LogLevel.INFO, 'Google Identity Services loaded.');
                clearInterval(checkGis);
            }
        }, 100);
    }

    public configure(config: Pick<SystemConfig, 'googleApiKey' | 'googleClientId'>) {
        this.config = config;
    }

    public async init(): Promise<void> {
        return new Promise((resolve, reject) => {
            const checkReady = setInterval(async () => {
                if (this.isGapiReady && this.isGisReady && this.config) {
                    clearInterval(checkReady);
                    try {
                        await this.gapi.client.init({
                            apiKey: this.config.googleApiKey,
                            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest'],
                        });

                        this.tokenClient = window.google.accounts.oauth2.initTokenClient({
                            client_id: this.config.googleClientId,
                            scope: 'https://www.googleapis.com/auth/gmail.send',
                            callback: '', // defined at request time
                        });
                        logService.log(LogLevel.INFO, 'GAPI and Token Client initialized.');
                        resolve();
                    } catch (error) {
                        reject(error);
                    }
                }
            }, 100);
        });
    }

    public async authenticate(): Promise<void> {
        if (!this.tokenClient) await this.init();

        return new Promise((resolve, reject) => {
            this.tokenClient.callback = (resp: any) => {
                if (resp.error) {
                    return reject(new Error(resp.error));
                }
                // We don't need to store the token ourselves, gapi client handles it
                logService.log(LogLevel.INFO, 'Gmail API access granted.');
                this.fetchUserInfo();
                resolve();
            };

            if (this.gapi.client.getToken() === null) {
                this.tokenClient.requestAccessToken({ prompt: 'consent' });
            } else {
                this.tokenClient.requestAccessToken({ prompt: '' }); // silent refresh
            }
        });
    }

    private async fetchUserInfo() {
        try {
            const res = await this.gapi.client.gmail.users.getProfile({ 'userId': 'me' });
            this.user = {
                email: res.result.emailAddress,
                name: '' // profile name not easily available here
            };
        } catch (err) {
            console.error('Error fetching user info:', err);
        }
    }

    public getAuthenticatedUser(): { email: string; name: string } | null {
        return this.user;
    }

    public getClient(): any {
        if (!this.gapi || !this.gapi.client) {
            throw new Error("GAPI client not initialized. Call init() first.");
        }
        return this.gapi.client;
    }
}

// Singleton instance
export const gapiService = new GapiService();
