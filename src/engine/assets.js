(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const ASSET_PATHS = {
    tileset: "assets/tileset.png?v=20261208b",
    overworld: "assets/sprites_overworld.png?v=20261208b",
    bossPumpkin: "assets/boss_pumpkin.png?v=20261208b",
    bgGrass: "assets/battle_bg_grass.png?v=20261208b",
    bgHighland: "assets/battle_bg_highland.png?v=20261208b",
    bgDesert: "assets/battle_bg_desert.png?v=20261208b",
    bgLava: "assets/battle_bg_lava.png?v=20261208b",
    worldMapBg: "assets/world_map_bg.png?v=20261208b",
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
