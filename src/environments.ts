import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

export type SceneLight='day'|'evening'|'night'

export interface ScenePreset {
 title: string
 light: SceneLight
 /** Resting hand: 0 a loose fist, 1 closed on a steering wheel, 2 a little more open. */
 pose: number
 height: number
 width: number
 angle: number
 roll: number
 tilt: number
 sun: number
 power: number
 color: number
 fill: number
 softness: number
 hemiSky: number
 hemiGround: number
 hemiPower: number
 metalExposure: number
 lume: number
 image?: string
 blur?: number
 brightness?: number
}

export const presets:ScenePreset[]=[
 {
  title:'Studio',light:'day',pose:0,height:154,width:134,angle:.32,roll:-.16,tilt:.08,
  sun:0,power:2.16,color:0xfff3e8,fill:1.25,softness:6,
  hemiSky:0xfff4ea,hemiGround:0x695038,hemiPower:.42,metalExposure:1,lume:0
 },
 {
  title:'Redwood forest',light:'day',pose:2,height:136,width:132,angle:.30,roll:-.13,tilt:.14,
  sun:.65,power:2.28,color:0xffecc8,fill:.95,softness:4.5,
  hemiSky:0xd8e8cc,hemiGround:0x3d482a,hemiPower:.44,metalExposure:.96,lume:0,
  image:'forest.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Vinyl lounge',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.12,tilt:.10,
  sun:-.35,power:1.12,color:0xffc078,fill:.56,softness:8.5,
  hemiSky:0x7c4e24,hemiGround:0x1e120a,hemiPower:.24,metalExposure:.46,lume:.55,
  image:'vinyl-room.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Desert canyon',light:'day',pose:2,height:138,width:132,angle:.28,roll:-.14,tilt:.12,
  sun:.20,power:2.48,color:0xffd2a4,fill:1.12,softness:5.0,
  hemiSky:0xffe4c8,hemiGround:0x8f4424,hemiPower:.50,metalExposure:1.02,lume:0,
  image:'canyon.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Watch boutique',light:'day',pose:2,height:144,width:132,angle:.28,roll:-.14,tilt:.10,
  sun:.25,power:2.38,color:0xfff0dc,fill:1.22,softness:5.0,
  hemiSky:0xfff2e2,hemiGround:0x7d6d5d,hemiPower:.45,metalExposure:1.04,lume:0,
  image:'boutique.jpg',blur:.0028,brightness:.94
 },
 {
  title:'Golden hour',light:'evening',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.16,
  sun:-1.15,power:2.95,color:0xffca90,fill:1.22,softness:2.8,
  hemiSky:0xffd5a0,hemiGround:0x5c3e26,hemiPower:.48,metalExposure:1.02,lume:0,
  image:'golden.jpg',blur:.0032,brightness:.92
 },
 {
  title:'Clay court',light:'day',pose:2,height:134,width:132,angle:.32,roll:-.12,tilt:.16,
  sun:.60,power:2.82,color:0xfff0da,fill:.88,softness:1.8,
  hemiSky:0xd8ecff,hemiGround:0x8f4e32,hemiPower:.50,metalExposure:1.15,lume:0,
  image:'tennis.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Wood library',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.30,power:1.38,color:0xffd092,fill:.72,softness:8.0,
  hemiSky:0x855c34,hemiGround:0x16241a,hemiPower:.28,metalExposure:.52,lume:.28,
  image:'library.jpg',blur:.0030,brightness:.84
 },
 {
  title:'Highland loch',light:'day',pose:2,height:138,width:130,angle:.28,roll:-.13,tilt:.12,
  sun:-.32,power:2.10,color:0xe4edf5,fill:1.10,softness:8.2,
  hemiSky:0xd4dde6,hemiGround:0x4b463a,hemiPower:.46,metalExposure:.94,lume:0,
  image:'highlands.jpg',blur:.0030,brightness:.91
 },
 {
  title:'Concrete atrium',light:'day',pose:0,height:142,width:132,angle:.28,roll:-.14,tilt:.09,
  sun:.58,power:2.36,color:0xf6f8fa,fill:1.12,softness:4.2,
  hemiSky:0xeaf0f4,hemiGround:0x787872,hemiPower:.48,metalExposure:1.05,lume:0,
  image:'concrete-atrium.jpg',blur:.0028,brightness:.94
 },
 {
  title:'Big Sur cliff',light:'day',pose:2,height:136,width:132,angle:.30,roll:-.13,tilt:.16,
  sun:.88,power:2.76,color:0xffdfae,fill:.98,softness:2.3,
  hemiSky:0xe6e8ec,hemiGround:0x76664c,hemiPower:.50,metalExposure:1.10,lume:0,
  image:'big-sur.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Bright daylight',light:'day',pose:2,height:134,width:132,angle:.36,roll:-.1,tilt:.22,
  sun:1.08,power:2.7,color:0xfff3de,fill:.7,softness:1.5,
  hemiSky:0xdceeff,hemiGround:0x7c6f5d,hemiPower:.5,metalExposure:1.25,lume:0,
  image:'park.jpg',blur:.0065,brightness:.94
 },
 {
  title:'Monaco paddock',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.18,
  sun:.78,power:2.88,color:0xfff7ea,fill:.86,softness:1.8,
  hemiSky:0xcce6ff,hemiGround:0xa69b8c,hemiPower:.54,metalExposure:1.18,lume:0,
  image:'monaco-paddock.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Ocean aquarium',light:'night',pose:0,height:144,width:130,angle:.28,roll:-.11,tilt:.08,
  sun:-.45,power:.82,color:0x78d2e8,fill:.42,softness:8.5,
  hemiSky:0x226882,hemiGround:0x0c1c24,hemiPower:.26,metalExposure:.40,lume:.82,
  image:'aquarium.jpg',blur:.0028,brightness:.86
 },
 {
  title:'Corner office',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.12,tilt:.10,
  sun:.80,power:2.20,color:0xf0f6ff,fill:.98,softness:4.5,
  hemiSky:0xdcecff,hemiGround:0x5c4a3c,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'office.jpg',blur:.0032,brightness:.94
 },
 {
  title:'Evening lounge',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.65,power:1.32,color:0xffcc94,fill:.70,softness:8.5,
  hemiSky:0x8a5b32,hemiGround:0x1a120d,hemiPower:.28,metalExposure:.50,lume:.30,
  image:'lounge.jpg',blur:.0034,brightness:.82
 },
 {
  title:'Botanical house',light:'day',pose:2,height:138,width:132,angle:.28,roll:-.14,tilt:.12,
  sun:.10,power:2.34,color:0xfffdf4,fill:1.15,softness:6.0,
  hemiSky:0xf6f8f2,hemiGround:0x4a5642,hemiPower:.48,metalExposure:1.04,lume:0,
  image:'greenhouse.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Mountain onsen',light:'evening',pose:0,height:142,width:128,angle:.26,roll:-.11,tilt:.08,
  sun:.75,power:.76,color:0xffd2a4,fill:.44,softness:9.2,
  hemiSky:0x2e6094,hemiGround:0x181f28,hemiPower:.30,metalExposure:.38,lume:.72,
  image:'onsen.jpg',blur:.0028,brightness:.86
 },
 {
  title:'Rainy London',light:'day',pose:0,height:140,width:130,angle:.28,roll:-.13,tilt:.10,
  sun:-.15,power:2.04,color:0xe2eaf2,fill:1.10,softness:8.5,
  hemiSky:0xd2dce6,hemiGround:0x42454a,hemiPower:.46,metalExposure:.92,lume:0,
  image:'rainy-london.jpg',blur:.0030,brightness:.90
 },
 {
  title:'Bioluminescent bay',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.48,power:.44,color:0x7acae6,fill:.28,softness:10,
  hemiSky:0x22385c,hemiGround:0x0c5674,hemiPower:.20,metalExposure:.24,lume:1.0,
  image:'bioluminescent-bay.jpg',blur:.0024,brightness:.86
 },
 {
  title:'Watchmaker bench',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.13,tilt:.10,
  sun:-.52,power:2.32,color:0xf4f8ff,fill:1.06,softness:4.8,
  hemiSky:0xe6effa,hemiGround:0x3f5444,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'watchmaker.jpg',blur:.0028,brightness:.93
 },
 {
  title:'Flight deck',light:'night',pose:1,height:138,width:128,angle:.14,roll:-.10,tilt:.06,
  sun:.65,power:.72,color:0x9ab0de,fill:.36,softness:9.5,
  hemiSky:0x384d7a,hemiGround:0x261a10,hemiPower:.22,metalExposure:.34,lume:.90,
  image:'cockpit.jpg',blur:.0026,brightness:.84
 },
 {
  title:'Paris café',light:'day',pose:0,height:138,width:130,angle:.28,roll:-.14,tilt:.12,
  sun:-.30,power:2.55,color:0xffe8cc,fill:1.18,softness:3.2,
  hemiSky:0xfff0dc,hemiGround:0x9c9286,hemiPower:.48,metalExposure:1.05,lume:0,
  image:'paris-cafe.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Night (Lume)',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.35,power:.32,color:0x7aa4e8,fill:.22,softness:10,
  hemiSky:0x263a66,hemiGround:0x070910,hemiPower:.14,metalExposure:.17,lume:1.0,
  image:'night.jpg',blur:.0026,brightness:.78
 },
 {
  title:'Grand concourse',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.13,tilt:.10,
  sun:-.68,power:2.46,color:0xffe4bc,fill:1.04,softness:3.4,
  hemiSky:0xf2e4cc,hemiGround:0x78664e,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'grand-concourse.jpg',blur:.0028,brightness:.93
 },
 {
  title:'Alpine summit',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.12,tilt:.18,
  sun:-.35,power:2.95,color:0xf2f7ff,fill:.90,softness:1.8,
  hemiSky:0xc8e4ff,hemiGround:0xd0dce8,hemiPower:.60,metalExposure:1.18,lume:0,
  image:'alpine.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Venice canal',light:'day',pose:0,height:138,width:130,angle:.28,roll:-.13,tilt:.12,
  sun:-.35,power:2.60,color:0xffe8cc,fill:1.02,softness:2.8,
  hemiSky:0xe6f0ff,hemiGround:0x566b64,hemiPower:.48,metalExposure:1.08,lume:0,
  image:'venice.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Porsche 911',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:-.48,power:2.35,color:0xe6f0ff,fill:1.18,softness:5.5,
  hemiSky:0xdce8ff,hemiGround:0x2a2b30,hemiPower:.44,metalExposure:.98,lume:0,
  image:'porsche.jpg',blur:.0022,brightness:.94
 },
 {
  title:'Jazz cellar',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.12,tilt:.08,
  sun:.35,power:.88,color:0xffc694,fill:.44,softness:9.0,
  hemiSky:0x3b4d7c,hemiGround:0x1c120b,hemiPower:.24,metalExposure:.42,lume:.75,
  image:'jazz-club.jpg',blur:.0030,brightness:.84
 },
 {
  title:'Candlelit dinner',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.38,power:1.08,color:0xffba70,fill:.52,softness:8.5,
  hemiSky:0x704620,hemiGround:0x181412,hemiPower:.22,metalExposure:.44,lume:.48,
  image:'dinner.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Bamboo grove',light:'day',pose:2,height:136,width:132,angle:.30,roll:-.13,tilt:.14,
  sun:.25,power:2.24,color:0xf8faee,fill:1.06,softness:5.5,
  hemiSky:0xecf4e6,hemiGround:0x425634,hemiPower:.46,metalExposure:.98,lume:0,
  image:'bamboo.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Coral reef',light:'day',pose:2,height:138,width:130,angle:.32,roll:-.12,tilt:.14,
  sun:.55,power:2.05,color:0x9ae2ee,fill:.75,softness:6.5,
  hemiSky:0x4bc0d6,hemiGround:0x0b3a4a,hemiPower:.44,metalExposure:.84,lume:.30,
  image:'coral-reef.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Café racer',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.70,power:2.72,color:0xfff3de,fill:.94,softness:2.2,
  hemiSky:0xd8ecff,hemiGround:0x455046,hemiPower:.48,metalExposure:1.14,lume:0,
  image:'motorcycle.jpg',blur:.0024,brightness:.94
 },
 {
  title:'Deep dive',light:'night',pose:0,height:144,width:130,angle:.30,roll:-.11,tilt:.08,
  sun:-.30,power:.42,color:0x62b8d8,fill:.26,softness:10,
  hemiSky:0x1c5878,hemiGround:0x05101a,hemiPower:.20,metalExposure:.24,lume:1.0,
  image:'deep-dive.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Moroccan riad',light:'day',pose:2,height:138,width:132,angle:.28,roll:-.13,tilt:.12,
  sun:.72,power:2.58,color:0xffddb4,fill:1.06,softness:3.2,
  hemiSky:0xdceeff,hemiGround:0x8c553b,hemiPower:.49,metalExposure:1.06,lume:0,
  image:'riad.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Manhattan dusk',light:'evening',pose:0,height:142,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:-.35,power:1.05,color:0xa4bce8,fill:.46,softness:9.0,
  hemiSky:0x486699,hemiGround:0x161c28,hemiPower:.28,metalExposure:.46,lume:.65,
  image:'manhattan-dusk.jpg',blur:.0028,brightness:.85
 },
 {
  title:'Observatory',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:.65,power:.38,color:0x94b8ec,fill:.24,softness:10,
  hemiSky:0x263e64,hemiGround:0x090b0f,hemiPower:.16,metalExposure:.20,lume:1.0,
  image:'observatory.jpg',blur:.0022,brightness:.84
 },
 {
  title:'Kyoto garden',light:'day',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.14,
  sun:-.30,power:2.38,color:0xfff0dc,fill:1.05,softness:3.8,
  hemiSky:0xf4eee6,hemiGround:0x4f5c3a,hemiPower:.48,metalExposure:1.04,lume:0,
  image:'kyoto.jpg',blur:.0030,brightness:.93
 },
 {
  title:'First class',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.13,tilt:.10,
  sun:-.35,power:2.50,color:0xfff6ea,fill:1.05,softness:4.0,
  hemiSky:0xdceaff,hemiGround:0x7a6855,hemiPower:.46,metalExposure:1.05,lume:0,
  image:'first-class.jpg',blur:.0028,brightness:.94
 },
 {
  title:'Amalfi terrace',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.18,
  sun:.78,power:2.86,color:0xfff4e0,fill:.90,softness:1.8,
  hemiSky:0xcce6ff,hemiGround:0x8e8474,hemiPower:.54,metalExposure:1.18,lume:0,
  image:'amalfi-terrace.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Stone cloister',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.13,tilt:.10,
  sun:-.64,power:2.42,color:0xffe0b2,fill:1.02,softness:3.4,
  hemiSky:0xeee4d0,hemiGround:0x765c3e,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'stone-cloister.jpg',blur:.0028,brightness:.93
 },
 {
  title:'Tuscan vineyard',light:'day',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.16,
  sun:-.38,power:2.78,color:0xffd8a4,fill:1.04,softness:2.5,
  hemiSky:0xffe4bc,hemiGround:0x6b5b38,hemiPower:.48,metalExposure:1.06,lume:0,
  image:'vineyard.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Golf fairway',light:'day',pose:2,height:134,width:132,angle:.32,roll:-.12,tilt:.16,
  sun:-.38,power:2.68,color:0xffe8c4,fill:.95,softness:2.4,
  hemiSky:0xdceeff,hemiGround:0x4e6634,hemiPower:.50,metalExposure:1.12,lume:0,
  image:'golf.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Roadside diner',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.12,tilt:.08,
  sun:-.45,power:1.12,color:0xffc888,fill:.54,softness:8.4,
  hemiSky:0x485260,hemiGround:0x584a3e,hemiPower:.26,metalExposure:.46,lume:.64,
  image:'roadside-diner.jpg',blur:.0028,brightness:.82
 },
 {
  title:'Tailor atelier',light:'day',pose:0,height:140,width:130,angle:.26,roll:-.13,tilt:.10,
  sun:-.74,power:2.34,color:0xf6f7f4,fill:1.08,softness:4.8,
  hemiSky:0xeaece8,hemiGround:0x88623e,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'tailor-atelier.jpg',blur:.0028,brightness:.93
 },
 {
  title:'Sailboat helm',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.90,power:2.82,color:0xffe4be,fill:.94,softness:2.0,
  hemiSky:0xe2ecfa,hemiGround:0x7c5e3e,hemiPower:.50,metalExposure:1.16,lume:0,
  image:'sailboat-helm.jpg',blur:.0022,brightness:.94
 },
 {
  title:'Grand casino',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.32,power:1.18,color:0xffc882,fill:.58,softness:8.2,
  hemiSky:0x7c5328,hemiGround:0x16382b,hemiPower:.25,metalExposure:.46,lume:.40,
  image:'casino.jpg',blur:.0028,brightness:.85
 },
 {
  title:'Starlit camp',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.35,power:.36,color:0x8cb4ec,fill:.24,softness:10,
  hemiSky:0x243b68,hemiGround:0x090b12,hemiPower:.15,metalExposure:.19,lume:1.0,
  image:'starlit-camp.jpg',blur:.0022,brightness:.82
 },
 {
  title:'Tokyo neon',light:'night',pose:0,height:144,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:.45,power:.85,color:0xdccbf2,fill:.42,softness:9.0,
  hemiSky:0x574a78,hemiGround:0x101824,hemiPower:.24,metalExposure:.42,lume:.85,
  image:'tokyo-neon.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Track day',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.82,power:2.68,color:0xfff5e6,fill:.96,softness:2.6,
  hemiSky:0xd8ecff,hemiGround:0x1e2024,hemiPower:.44,metalExposure:1.06,lume:0,
  image:'track-day.jpg',blur:.0022,brightness:.93
 },
 {
  title:'Private hangar',light:'day',pose:2,height:136,width:132,angle:.30,roll:-.12,tilt:.14,
  sun:.72,power:2.58,color:0xfff6e8,fill:.94,softness:2.4,
  hemiSky:0xd6e8fa,hemiGround:0x706c64,hemiPower:.48,metalExposure:1.12,lume:0,
  image:'hangar.jpg',blur:.0028,brightness:.94
 },
 {
  title:'Glacier lagoon',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.12,tilt:.18,
  sun:-.58,power:2.78,color:0xf0f7ff,fill:.92,softness:1.9,
  hemiSky:0xcce4fa,hemiGround:0x6c8490,hemiPower:.54,metalExposure:1.14,lume:0,
  image:'glacier-lagoon.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Northern lights',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:.45,power:.44,color:0xaccfdc,fill:.28,softness:10,
  hemiSky:0x2a525c,hemiGround:0x0a161c,hemiPower:.18,metalExposure:.24,lume:1.0,
  image:'aurora.jpg',blur:.0024,brightness:.84
 },
 {
  title:'Lantern alley',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.11,tilt:.08,
  sun:-.48,power:.88,color:0xffb474,fill:.46,softness:8.8,
  hemiSky:0x305082,hemiGround:0x261a14,hemiPower:.28,metalExposure:.42,lume:.72,
  image:'lantern-alley.jpg',blur:.0028,brightness:.86
 },
 {
  title:'Autumn cabin',light:'day',pose:0,height:138,width:130,angle:.28,roll:-.13,tilt:.14,
  sun:-.38,power:2.62,color:0xfff0d8,fill:.92,softness:2.4,
  hemiSky:0xd4e8ff,hemiGround:0x6b553b,hemiPower:.48,metalExposure:1.12,lume:0,
  image:'cabin.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Overland 4x4',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:-.72,power:2.75,color:0xffd69e,fill:1.04,softness:3.0,
  hemiSky:0xffe4be,hemiGround:0x3b2c1e,hemiPower:.46,metalExposure:1.05,lume:0,
  image:'overland.jpg',blur:.0022,brightness:.93
 },
 {
  title:'Infinity pool',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.18,
  sun:-.35,power:2.88,color:0xfff8ec,fill:.86,softness:1.7,
  hemiSky:0xd6f2ff,hemiGround:0x58a0b0,hemiPower:.54,metalExposure:1.18,lume:0,
  image:'poolside.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Classic Riva',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.55,power:2.4,color:0xfff2dc,fill:1.02,softness:2.4,
  hemiSky:0xd8eeff,hemiGround:0x704220,hemiPower:.48,metalExposure:1.14,lume:0,
  image:'riva-boat.jpg',blur:.0022,brightness:.94
 },
 {
  title:'Salt flats',light:'day',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.16,
  sun:-1.02,power:2.68,color:0xffd8aa,fill:1.06,softness:2.6,
  hemiSky:0xf2dce4,hemiGround:0xadb4c2,hemiPower:.54,metalExposure:1.06,lume:0,
  image:'salt-flats.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Recording studio',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.12,tilt:.10,
  sun:-.52,power:1.06,color:0xffbe76,fill:.52,softness:8.6,
  hemiSky:0x6e4422,hemiGround:0x362416,hemiPower:.24,metalExposure:.44,lume:.62,
  image:'recording-studio.jpg',blur:.0028,brightness:.85
 },
 {
  title:'Misty fjord',light:'day',pose:2,height:138,width:130,angle:.28,roll:-.13,tilt:.12,
  sun:-.48,power:2.14,color:0xe4eef4,fill:1.08,softness:8.2,
  hemiSky:0xd6e0e6,hemiGround:0x344446,hemiPower:.46,metalExposure:.95,lume:0,
  image:'misty-fjord.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Orbital cupola',light:'night',pose:0,height:142,width:128,angle:.26,roll:-.11,tilt:.08,
  sun:-.58,power:1.15,color:0xd4e8ff,fill:.46,softness:4.0,
  hemiSky:0x1e3658,hemiGround:0x3b5875,hemiPower:.28,metalExposure:.52,lume:.65,
  image:'orbital-cupola.jpg',blur:.0024,brightness:.86
 },
 {
  title:'Yacht deck',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.20,
  sun:.90,power:2.85,color:0xfff6e8,fill:.82,softness:1.8,
  hemiSky:0xcce8ff,hemiGround:0x6b5b43,hemiPower:.52,metalExposure:1.20,lume:0,
  image:'yacht.jpg',blur:.0032,brightness:.94
 },
 {
  title:'Sakura spring',light:'day',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.14,
  sun:-.40,power:2.52,color:0xfff0e6,fill:1.10,softness:3.4,
  hemiSky:0xf7eae8,hemiGround:0x7c746c,hemiPower:.50,metalExposure:1.08,lume:0,
  image:'sakura.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Art gallery',light:'day',pose:0,height:146,width:132,angle:.30,roll:-.15,tilt:.08,
  sun:-.10,power:2.24,color:0xfff8f2,fill:1.25,softness:6.5,
  hemiSky:0xf7f5f0,hemiGround:0x8f887d,hemiPower:.46,metalExposure:1.02,lume:0,
  image:'gallery.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Rooftop bar',light:'night',pose:0,height:142,width:128,angle:.24,roll:-.11,tilt:.08,
  sun:-.55,power:.80,color:0xffc690,fill:.42,softness:9.0,
  hemiSky:0x2e507c,hemiGround:0x201b17,hemiPower:.25,metalExposure:.38,lume:.78,
  image:'rooftop-bar.jpg',blur:.0028,brightness:.85
 },
 {
  title:'Sleeper train',light:'evening',pose:0,height:142,width:128,angle:.24,roll:-.12,tilt:.10,
  sun:-.35,power:1.25,color:0xffc684,fill:.62,softness:8.5,
  hemiSky:0x4b5c78,hemiGround:0x26160d,hemiPower:.24,metalExposure:.46,lume:.45,
  image:'train.jpg',blur:.0030,brightness:.82
 },
 {
  title:'Sahara dunes',light:'day',pose:2,height:136,width:132,angle:.28,roll:-.14,tilt:.16,
  sun:-.38,power:2.90,color:0xffd199,fill:1.05,softness:2.2,
  hemiSky:0xffe2be,hemiGround:0x8a6038,hemiPower:.50,metalExposure:1.08,lume:0,
  image:'desert.jpg',blur:.0030,brightness:.93
 },
 {
  title:'Opera box',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.35,power:1.16,color:0xffcc8a,fill:.60,softness:8.5,
  hemiSky:0x7a5428,hemiGround:0x2a0e10,hemiPower:.24,metalExposure:.46,lume:.40,
  image:'opera.jpg',blur:.0030,brightness:.84
 },
 {
  title:'Milan arcade',light:'day',pose:2,height:138,width:132,angle:.28,roll:-.13,tilt:.12,
  sun:.75,power:2.65,color:0xfff2dc,fill:1.08,softness:2.6,
  hemiSky:0xe4f0ff,hemiGround:0x99866e,hemiPower:.50,metalExposure:1.10,lume:0,
  image:'milan.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Santorini cliff',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.18,
  sun:-.35,power:2.95,color:0xf8fbff,fill:.96,softness:1.7,
  hemiSky:0xcce8ff,hemiGround:0xd0d4d8,hemiPower:.58,metalExposure:1.20,lume:0,
  image:'santorini.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Vintage Ferrari',light:'day',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.60,power:2.65,color:0xffe4bc,fill:1.05,softness:3.5,
  hemiSky:0xe6eeff,hemiGround:0x5c3c24,hemiPower:.46,metalExposure:1.04,lume:0,
  image:'vintage-ferrari.jpg',blur:.0022,brightness:.93
 },
 {
  title:'Ski gondola',light:'day',pose:0,height:138,width:130,angle:.26,roll:-.12,tilt:.12,
  sun:.78,power:2.74,color:0xf0f7ff,fill:.98,softness:2.2,
  hemiSky:0xc2dfff,hemiGround:0x8ea2b8,hemiPower:.54,metalExposure:1.16,lume:0,
  image:'ski-gondola.jpg',blur:.0026,brightness:.94
 },
 {
  title:'Burgundy cellar',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.72,power:1.16,color:0xffc078,fill:.56,softness:8.2,
  hemiSky:0x7a542e,hemiGround:0x261a10,hemiPower:.24,metalExposure:.46,lume:.44,
  image:'wine-cellar.jpg',blur:.0028,brightness:.85
 },
 {
  title:'Fireside chalet',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.38,power:1.18,color:0xffb366,fill:.58,softness:8.5,
  hemiSky:0x7a421e,hemiGround:0x1c1008,hemiPower:.25,metalExposure:.46,lume:.40,
  image:'fireside.jpg',blur:.0030,brightness:.84
 },
 {
  title:'Volcanic coast',light:'day',pose:2,height:138,width:130,angle:.28,roll:-.13,tilt:.12,
  sun:-.35,power:2.16,color:0xe6eff8,fill:1.08,softness:8.0,
  hemiSky:0xd6e2ee,hemiGround:0x26292e,hemiPower:.46,metalExposure:.96,lume:0,
  image:'iceland.jpg',blur:.0030,brightness:.92
 },
 {
  title:'Coastal lighthouse',light:'night',pose:0,height:144,width:130,angle:.28,roll:-.11,tilt:.07,
  sun:-.42,power:.46,color:0xb8cde4,fill:.28,softness:9.6,
  hemiSky:0x2a4464,hemiGround:0x141b22,hemiPower:.19,metalExposure:.25,lume:.96,
  image:'coastal-lighthouse.jpg',blur:.0026,brightness:.82
 },
 {
  title:'Billiard hall',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.36,power:1.18,color:0xffc882,fill:.56,softness:7.8,
  hemiSky:0x744a24,hemiGround:0x1c4a34,hemiPower:.27,metalExposure:.46,lume:.42,
  image:'billiard-hall.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Ship bridge',light:'night',pose:0,height:144,width:130,angle:.26,roll:-.11,tilt:.07,
  sun:.58,power:.44,color:0x90b4dc,fill:.26,softness:9.5,
  hemiSky:0x223b5a,hemiGround:0x281210,hemiPower:.18,metalExposure:.24,lume:.96,
  image:'ship-bridge.jpg',blur:.0024,brightness:.84
 },
 {
  title:'Lava caldera',light:'night',pose:0,height:144,width:130,angle:.28,roll:-.11,tilt:.07,
  sun:-.45,power:.66,color:0xff9d5c,fill:.32,softness:9.0,
  hemiSky:0x242c4a,hemiGround:0x4a1d0c,hemiPower:.22,metalExposure:.32,lume:.90,
  image:'lava-caldera.jpg',blur:.0026,brightness:.84
 },
 {
  title:'Marina twilight',light:'evening',pose:0,height:142,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:-.84,power:1.16,color:0xffcba8,fill:.54,softness:8.2,
  hemiSky:0x526fa0,hemiGround:0x262e3c,hemiPower:.32,metalExposure:.50,lume:.54,
  image:'marina-twilight.jpg',blur:.0028,brightness:.78
 },
 {
  title:'Winter village',light:'night',pose:0,height:144,width:130,angle:.28,roll:-.11,tilt:.07,
  sun:.48,power:.56,color:0xc2d6ee,fill:.32,softness:9.4,
  hemiSky:0x264468,hemiGround:0x3b3430,hemiPower:.23,metalExposure:.30,lume:.90,
  image:'winter-village.jpg',blur:.0026,brightness:.82
 },
 {
  title:'Touring coupe',light:'night',pose:1,height:133,width:125,angle:.08,roll:-.085,tilt:.06,
  sun:.58,power:.78,color:0xffd29e,fill:.38,softness:8.8,
  hemiSky:0x5a4834,hemiGround:0x161412,hemiPower:.22,metalExposure:.36,lume:.88,
  image:'touring-coupe.jpg',blur:.0022,brightness:.80
 },
 {
  title:'Izakaya counter',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.58,power:1.24,color:0xffc684,fill:.60,softness:8.2,
  hemiSky:0x7c542c,hemiGround:0x4c341c,hemiPower:.28,metalExposure:.48,lume:.44,
  image:'izakaya-counter.jpg',blur:.0028,brightness:.80
 },
 {
  title:'Film darkroom',light:'night',pose:0,height:144,width:128,angle:.24,roll:-.11,tilt:.08,
  sun:-.74,power:.62,color:0xff8c66,fill:.30,softness:8.4,
  hemiSky:0x542218,hemiGround:0x221612,hemiPower:.20,metalExposure:.32,lume:.90,
  image:'film-darkroom.jpg',blur:.0026,brightness:.80
 },
 {
  title:'Firefly glade',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.56,power:.38,color:0x9ac4bc,fill:.24,softness:10,
  hemiSky:0x203a34,hemiGround:0x1e2614,hemiPower:.16,metalExposure:.20,lume:1.0,
  image:'firefly-glade.jpg',blur:.0026,brightness:.76
 },
 {
  title:'Seaplane dock',light:'day',pose:2,height:134,width:132,angle:.34,roll:-.11,tilt:.18,
  sun:.82,power:2.82,color:0xfff5e4,fill:.90,softness:1.9,
  hemiSky:0xc8e4ff,hemiGround:0x466d66,hemiPower:.52,metalExposure:1.16,lume:0,
  image:'seaplane-dock.jpg',blur:.0030,brightness:.94
 },
 {
  title:'Whisky distillery',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:-.56,power:1.14,color:0xffbc72,fill:.54,softness:8.2,
  hemiSky:0x6e4826,hemiGround:0x3b2416,hemiPower:.25,metalExposure:.45,lume:.48,
  image:'whisky-distillery.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Art Deco lobby',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.58,power:1.24,color:0xffd292,fill:.60,softness:8.0,
  hemiSky:0x7e5e32,hemiGround:0x1a382c,hemiPower:.27,metalExposure:.48,lume:.38,
  image:'art-deco-lobby.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Vintage garage',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.56,power:1.18,color:0xffc684,fill:.56,softness:7.8,
  hemiSky:0x6a5a4c,hemiGround:0x3a2618,hemiPower:.27,metalExposure:.46,lume:.48,
  image:'vintage-garage.jpg',blur:.0028,brightness:.84
 },
 {
  title:'Desert dusk',light:'evening',pose:2,height:142,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:-.82,power:1.06,color:0xffbe8a,fill:.50,softness:8.4,
  hemiSky:0x6b5c86,hemiGround:0x3a241c,hemiPower:.30,metalExposure:.46,lume:.58,
  image:'desert-dusk.jpg',blur:.0028,brightness:.82
 },
 {
  title:'Clock tower',light:'evening',pose:0,height:142,width:128,angle:.22,roll:-.12,tilt:.10,
  sun:.72,power:1.22,color:0xffcc86,fill:.58,softness:7.8,
  hemiSky:0x665850,hemiGround:0x3c342e,hemiPower:.28,metalExposure:.48,lume:.44,
  image:'clock-tower.jpg',blur:.0028,brightness:.83
 },
 {
  title:'Riverboat deck',light:'evening',pose:0,height:142,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:.78,power:1.18,color:0xffc686,fill:.54,softness:8.0,
  hemiSky:0x426699,hemiGround:0x34241e,hemiPower:.30,metalExposure:.48,lume:.56,
  image:'riverboat-deck.jpg',blur:.0028,brightness:.82
 },
 {
  title:'Control tower',light:'night',pose:0,height:144,width:130,angle:.26,roll:-.11,tilt:.07,
  sun:-.54,power:.44,color:0x8ac4dc,fill:.26,softness:9.6,
  hemiSky:0x1b3446,hemiGround:0x262018,hemiPower:.18,metalExposure:.24,lume:.98,
  image:'control-tower.jpg',blur:.0024,brightness:.84
 },
 {
  title:'Lakeside fire',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.68,power:.56,color:0xff9a52,fill:.28,softness:9.2,
  hemiSky:0x1c2c4a,hemiGround:0x3c2212,hemiPower:.18,metalExposure:.28,lume:.94,
  image:'lakeside-fire.jpg',blur:.0026,brightness:.82
 },
 {
  title:'Subway platform',light:'night',pose:0,height:144,width:128,angle:.24,roll:-.11,tilt:.08,
  sun:.64,power:.58,color:0xbce0d4,fill:.30,softness:8.8,
  hemiSky:0x2f423c,hemiGround:0x1c201e,hemiPower:.21,metalExposure:.30,lume:.90,
  image:'subway-platform.jpg',blur:.0026,brightness:.76
 },
 {
  title:'Shanghai Bund',light:'night',pose:0,height:144,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:.20,power:.78,color:0xd6c4f4,fill:.40,softness:9.0,
  hemiSky:0x4a4478,hemiGround:0x241a22,hemiPower:.23,metalExposure:.40,lume:.86,
  image:'shanghai-bund.jpg',blur:.0022,brightness:.90
 },
 {
  title:'St Peter\'s Square',light:'night',pose:0,height:144,width:130,angle:.28,roll:-.11,tilt:.07,
  sun:-.55,power:.74,color:0xffe6c0,fill:.38,softness:8.6,
  hemiSky:0x2c2e3c,hemiGround:0x4a4234,hemiPower:.22,metalExposure:.36,lume:.88,
  image:'st-peters-square.jpg',blur:.0022,brightness:.90
 },
 {
  title:'Italian piazza',light:'night',pose:0,height:144,width:130,angle:.26,roll:-.11,tilt:.08,
  sun:.62,power:.76,color:0xffd8a0,fill:.36,softness:8.4,
  hemiSky:0x1e2c50,hemiGround:0x3c2c1c,hemiPower:.21,metalExposure:.35,lume:.90,
  image:'italian-piazza.jpg',blur:.0022,brightness:.90
 },
 {
  title:'Moonlit golf',light:'night',pose:0,height:146,width:130,angle:.30,roll:-.10,tilt:.06,
  sun:-.30,power:.48,color:0xa8c0e8,fill:.28,softness:9.6,
  hemiSky:0x2c4066,hemiGround:0x1a2414,hemiPower:.18,metalExposure:.25,lume:.98,
  image:'moonlit-golf.jpg',blur:.0022,brightness:.90
 }
]

const textures=new T.TextureLoader()
const backdrops=new Map<string,Promise<T.Texture>>()
/** A dropped request is tried once more, past any copy of the failure that the browser kept. */
async function fetchBackdrop(name:string){
 const tex=await textures.loadAsync('./'+name).catch(()=>textures.loadAsync(`./${name}?${Date.now()}`))
 tex.colorSpace=T.SRGBColorSpace
 tex.mapping=T.EquirectangularReflectionMapping
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 return tex
}
function loadBackdrop(name:string){
 let photo=backdrops.get(name)
 if(!photo){
  photo=fetchBackdrop(name)
  backdrops.set(name,photo)
  // Only photos that arrived are kept, so choosing the scene again starts afresh.
  photo.catch(()=>backdrops.delete(name))
 }
 return photo
}

// The blur of the lens, laid over a photo once when its scene opens.
// A smooth 24-tap Vogel spiral with mip-matched sampling (no ghosting or pixelation).
const lens=new T.ShaderMaterial({
 uniforms:{photo:{value:null as T.Texture|null},blur:{value:.003},imageAspect:{value:16/9}},
 depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
  varying vec2 vUv;
  uniform sampler2D photo;
  uniform float blur,imageAspect;
  void main(){
   const float GOLDEN=2.39996323;
   vec2 radius=vec2(blur,blur*imageAspect);
   float lod=clamp(blur*260.,0.,2.2);
   vec3 acc=vec3(0.);
   float wSum=0.;
   for(int i=0;i<24;i++){
    float fi=float(i)+.5;
    float r=sqrt(fi/24.);
    float a=fi*GOLDEN;
    vec2 off=vec2(cos(a),sin(a))*r*radius;
    float w=1.-.35*r*r;
    acc+=textureLod(photo,clamp(vUv+off,vec2(.003),vec2(.997)),lod).rgb*w;
    wSum+=w;
   }
   gl_FragColor=vec4(acc/wSum,1.);
  }`
})
const lensQuad=new FullScreenQuad(lens)
// Half floats, so that dark gradients stay free of bands.
const blurred=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})

// Screen-space parallax backdrop with an aspect-preserving cover fit.
// Moves smoothly with wrist roll/tilt/zoom so environments feel grounded in 3D space.
const backdropMat=new T.ShaderMaterial({
 uniforms:{
  photo:{value:blurred.texture},
  screenAspect:{value:16/9},
  imageAspect:{value:16/9},
  parallax:{value:new T.Vector2()},
  zoomScale:{value:.78},
  brightness:{value:1}
 },
 depthTest:false,
 depthWrite:false,
 vertexShader:`
  varying vec2 vUv;
  void main(){
   vUv=uv;
   gl_Position=vec4(position.xy,.9999,1.);
  }`,
 fragmentShader:`
  varying vec2 vUv;
  uniform sampler2D photo;
  uniform float screenAspect,imageAspect,zoomScale,brightness;
  uniform vec2 parallax;
  void main(){
   vec2 p=vUv-.5;
   float ratio=screenAspect/max(.001,imageAspect);
   if(ratio>1.) p.y/=ratio;
   else p.x*=ratio;
   float scale=clamp(.85-(zoomScale-.78)*.06,.75,.90);
   vec2 uv=clamp(p*scale+.5+parallax,vec2(.003),vec2(.997));
   float vig=1.-.26*dot(vUv-.5,vUv-.5);
   gl_FragColor=vec4(texture2D(photo,uv).rgb*brightness*vig,1.);
   #include <colorspace_fragment>
  }`
})
const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),backdropMat)
backdrop.frustumCulled=false
backdrop.renderOrder=-10

export function updateBackdrop(aspect:number,roll:number,tilt:number,zoom:number){
 const u=backdropMat.uniforms
 u.screenAspect.value=aspect
 u.parallax.value.set(
  T.MathUtils.clamp(-roll*.055,-.068,.068),
  T.MathUtils.clamp(tilt*.055,-.058,.058)
 )
 u.zoomScale.value=zoom
}

/** Load the photo of a scene. The studio has none. */
export async function loadPhoto({image}:ScenePreset){
 return image?loadBackdrop(image):null
}

/** Drop the decoded photo once blurred backdrop and reflections have been rendered from it. */
export function releasePhoto({image}:ScenePreset,photo:T.Texture|null){
 if(!photo)return
 if(image)backdrops.delete(image)
 photo.dispose()
}

export function showBackdrop(renderer:T.WebGLRenderer,scene:T.Scene,preset:ScenePreset,photo:T.Texture|null){
 if(!photo){
  backdrop.removeFromParent()
  return
 }
 const {width=16,height=9}=photo.image as {width?:number;height?:number},u=backdropMat.uniforms
 lens.uniforms.photo.value=photo
 lens.uniforms.blur.value=preset.blur??.003
 lens.uniforms.imageAspect.value=u.imageAspect.value=width/height
 const size=Math.min(1,2048/width)
 blurred.setSize(Math.round(width*size),Math.round(height*size))
 renderer.setRenderTarget(blurred)
 lensQuad.render(renderer)
 renderer.setRenderTarget(null)
 lens.uniforms.photo.value=null
 u.brightness.value=preset.brightness??1
 scene.add(backdrop)
}
