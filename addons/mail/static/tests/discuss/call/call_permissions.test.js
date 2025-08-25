import {
    click,
    contains,
    defineMailModels,
    mockGetMedia,
    openDiscuss,
    start,
    startServer,
} from "@mail/../tests/mail_test_helpers";

import { describe, test } from "@odoo/hoot";

import { patchWithCleanup } from "@web/../tests/web_test_helpers";
import { browser } from "@web/core/browser/browser";
import { delay } from "@web/core/utils/concurrency";

describe.current.tags("desktop");
defineMailModels();

test("Microphone permission dialog provides correct interaction options", async () => {
    const pyEnv = await startServer();
    const channelId = pyEnv["discuss.channel"].create({ name: "General" });

    let micCallCount = 0;
    let micPermissionState = "prompt";
    let cameraPermissionState = "granted";
    let testCase1Completed = false;

    mockGetMedia();
    const originalGetUserMediaMic = browser.navigator.mediaDevices.getUserMedia;
    patchWithCleanup(browser.navigator.mediaDevices, {
        async getUserMedia(constraints) {
            if (constraints.audio || constraints.video) {
                micCallCount++;
                if (micCallCount === 1 || (testCase1Completed && micCallCount === 3)) {
                    throw new DOMException("Permission denied", "NotAllowedError");
                }
            }
            return originalGetUserMediaMic.call(browser.navigator.mediaDevices, constraints);
        },
    });

    patchWithCleanup(browser.navigator, {
        permissions: {
            async query(descriptor) {
                const state =
                    descriptor.name === "microphone"
                        ? micPermissionState
                        : descriptor.name === "camera"
                        ? cameraPermissionState
                        : "granted";
                return {
                    state,
                    addEventListener: () => {},
                    removeEventListener: () => {},
                    onchange: null,
                };
            },
        },
    });

    const env = await start();
    const rtc = env.services["discuss.rtc"];

    rtc.state.permissionState = { microphone: "prompt", camera: "prompt" };

    await openDiscuss(channelId);
    await click("[title='Start Call']");

    // Phase 1 : Join with microphone

    await contains(
        ".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on'] .bg-warning .fa-exclamation-triangle"
    );
    await contains(
        ".o-discuss-CallActionList button.bg-danger[aria-label*='mute'] .bg-warning .fa-exclamation-triangle"
    );
    await contains(".modal[role='dialog']", { count: 1 });
    await click(".modal-footer button", { text: "Use Microphone" });
    await contains(".modal", { count: 0 });

    micPermissionState = "granted";
    rtc.state.permissionState.microphone = "granted";
    testCase1Completed = true;

    await contains(".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on']");
    await contains(".o-discuss-CallActionList button.bg-danger[aria-label*='ute']", { count: 0 });

    // Phase 2 : Join with microphone and camera

    rtc.state.permissionState.microphone = "undefined";
    rtc.state.permissionState.camera = "undefined";
    rtc.state.sendAudio = false;
    rtc.state.sendCamera = false;
    rtc.state.audioTrack?.stop();
    rtc.state.cameraTrack?.stop();
    rtc.state.sourceAudioStream = null;
    rtc.state.sourceCameraStream = null;
    rtc.state.audioTrack = undefined;
    rtc.state.cameraTrack = undefined;
    micPermissionState = "prompt";
    cameraPermissionState = "prompt";
    micCallCount = 2;
    rtc.selfSession.is_muted = true;
    rtc.selfSession.is_camera_on = false;
    rtc.state.micAudioTrack = undefined;

    await contains(
        ".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on'] .bg-warning .fa-exclamation-triangle"
    );
    await contains(
        ".o-discuss-CallActionList button.bg-danger[aria-label*='mute'] .bg-warning .fa-exclamation-triangle"
    );
    await click(".o-discuss-CallActionList button[aria-label='Unmute']");
    await contains(".modal[role='dialog']", { count: 1 });

    await click(".modal-footer button", { text: "Use Microphone and Camera" });
    await contains(".modal", { count: 0 });

    rtc.state.permissionState = {
        camera: "granted",
        microphone: "granted",
    };
    await delay(100);
    await contains(".o-discuss-CallActionList button.bg-danger", { count: 0 });
});

test("Camera permission dialog provides correct interaction options", async () => {
    const pyEnv = await startServer();
    const channelId = pyEnv["discuss.channel"].create({ name: "General" });

    let cameraCallCount = 0;
    let cameraPermissionState = "prompt";
    let microphonePermissionState = "prompt";
    let testCase1Completed = false;

    mockGetMedia();
    const originalGetUserMedia = browser.navigator.mediaDevices.getUserMedia;
    patchWithCleanup(browser.navigator.mediaDevices, {
        async getUserMedia(constraints) {
            if (constraints.video) {
                cameraCallCount++;
                if (cameraCallCount === 1 || (testCase1Completed && cameraCallCount === 3)) {
                    throw new DOMException("Permission denied", "NotAllowedError");
                }
            }
            return originalGetUserMedia.call(browser.navigator.mediaDevices, constraints);
        },
    });

    patchWithCleanup(browser.navigator, {
        permissions: {
            async query(descriptor) {
                const state =
                    descriptor.name === "camera"
                        ? cameraPermissionState
                        : descriptor.name === "microphone"
                        ? microphonePermissionState
                        : "granted";
                return {
                    state,
                    addEventListener: () => {},
                    removeEventListener: () => {},
                    onchange: null,
                };
            },
        },
    });

    const env = await start();
    const rtc = env.services["discuss.rtc"];
    rtc.state.permissionState = { camera: "prompt", microphone: "prompt" };

    await openDiscuss(channelId);
    await click("[title='Start Call']");

    await contains(
        ".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on'] .bg-warning .fa-exclamation-triangle"
    );

    // Phase 1: Use camera test
    await click(".o-discuss-CallActionList button[aria-label='Turn camera on']");
    await contains(".modal[role='dialog']", { count: 1 });
    await click(".modal-footer button", { text: "Use Camera" });
    await contains(".modal", { count: 0 });
    cameraPermissionState = "granted";
    testCase1Completed = true;

    // Phase 2 : Join without camera test
    rtc.state.permissionState.camera = "undefined";
    rtc.state.sendCamera = false;
    rtc.state.cameraTrack?.stop();
    rtc.state.sourceCameraStream = null;
    rtc.state.cameraTrack = undefined;
    cameraPermissionState = "prompt";
    await click(".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on']");
    await contains(".modal[role='dialog']", { count: 1 });
    microphonePermissionState = "granted";
    await click(".modal-footer button", { text: "Join without camera" });
    await contains(".modal", { count: 0 });
    await contains(".o-discuss-CallActionList button.bg-danger[aria-label='Turn camera on']");
    await contains(".o-discuss-CallActionList button.bg-danger[aria-label='Unmute']", { count: 0 });
});
