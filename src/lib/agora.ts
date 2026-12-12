"use client";

import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";
import type { CallType } from "@/types";

export interface JoinCallOptions {
  appId: string;
  channelName: string;
  token: string;
  uid?: number | string | null;
  callType: CallType;
  onLocalVideo?: (track: ICameraVideoTrack) => void;
  onRemoteVideo?: (track: IRemoteVideoTrack) => void;
  onUserPublished?: () => void;
  onUserLeft?: () => void;
}

/** Agora RTC wrapper (port of old services/agora.js). The SDK is loaded on demand, browser only. */
class AgoraService {
  private client: IAgoraRTCClient | null = null;
  private localAudio: IMicrophoneAudioTrack | null = null;
  private localVideo: ICameraVideoTrack | null = null;
  muted = false;
  videoOff = false;

  private async sdk() {
    const mod = await import("agora-rtc-sdk-ng");
    const AgoraRTC = mod.default;
    AgoraRTC.setLogLevel(3);
    return AgoraRTC;
  }

  async joinCall(o: JoinCallOptions): Promise<void> {
    const AgoraRTC = await this.sdk();
    try {
      if (!this.client) this.client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      const client = this.client;
      client.removeAllListeners();

      client.on("user-published", async (user: IAgoraRTCRemoteUser, mediaType: "audio" | "video" | "datachannel") => {
        if (mediaType === "datachannel") return;
        await client.subscribe(user, mediaType);
        if (mediaType === "audio") user.audioTrack?.play();
        if (mediaType === "video" && user.videoTrack) o.onRemoteVideo?.(user.videoTrack);
        o.onUserPublished?.();
      });
      client.on("user-left", () => o.onUserLeft?.());

      await client.join(o.appId, o.channelName, o.token, o.uid ?? null);

      this.localAudio = await AgoraRTC.createMicrophoneAudioTrack();
      this.muted = false;
      const tracks: Array<IMicrophoneAudioTrack | ICameraVideoTrack> = [this.localAudio];

      if (o.callType === "video") {
        try {
          this.localVideo = await AgoraRTC.createCameraVideoTrack();
          this.videoOff = false;
          tracks.push(this.localVideo);
          o.onLocalVideo?.(this.localVideo);
        } catch {
          this.videoOff = true; // no camera: continue as voice
        }
      }
      await client.publish(tracks);
    } catch (err) {
      await this.leaveCall();
      throw err;
    }
  }

  async toggleMute(): Promise<boolean> {
    if (!this.localAudio) return this.muted;
    this.muted = !this.muted;
    await this.localAudio.setEnabled(!this.muted);
    return this.muted;
  }

  async toggleVideo(): Promise<boolean> {
    if (!this.localVideo) return true;
    this.videoOff = !this.videoOff;
    await this.localVideo.setEnabled(!this.videoOff);
    return this.videoOff;
  }

  async leaveCall(): Promise<void> {
    try {
      this.localAudio?.stop();
      this.localAudio?.close();
      this.localVideo?.stop();
      this.localVideo?.close();
      if (this.client) {
        this.client.removeAllListeners();
        if (this.client.connectionState !== "DISCONNECTED") await this.client.leave();
      }
    } catch {
      /* already left */
    } finally {
      this.localAudio = null;
      this.localVideo = null;
      this.muted = false;
      this.videoOff = false;
    }
  }
}

export const agoraService = new AgoraService();
