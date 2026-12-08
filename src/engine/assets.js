(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const ASSET_PATHS = {
    tileset: "assets/tileset.png",
    overworld: "assets/sprites_overworld.png",
    bossPumpkin: "assets/boss_pumpkin.png",
    bgGrass: "assets/battle_bg_grass.png",
    bgHighland: "assets/battle_bg_highland.png",
    bgDesert: "assets/battle_bg_desert.png",
    bgLava: "assets/battle_bg_lava.png",
    worldMapBg: "assets/world_map_bg.png",
  };

  class AssetManager {
    constructor() {
      this.images = {};
    }

    loadImage(key, src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images[key] = img;
          resolve(img);
        };
        img.onerror = () => {
          console.warn("Failed to load asset:", src);
          resolve(null);
        };
        img.src = src;
      });
    }

    async loadAll() {
      const jobs = Object.entries(ASSET_PATHS).map(([k, v]) => this.loadImage(k, v));
      Object.values(PK.PET_SPECIES).forEach((sp) => {
        jobs.push(this.loadImage(`pet_front_${sp.id}`, sp.frontSprite));
        jobs.push(this.loadImage(`pet_back_${sp.id}`, sp.backSprite));
      });
      await Promise.all(jobs);
      return this.images;
    }

    get(key) {
      return this.images[key] || null;
    }
  }

  PK.assets = new AssetManager();
})(window);
