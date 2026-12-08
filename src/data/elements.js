(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  /**
   * 5-Element Restraint Cycle:
   * 植物(plant) -> 飞行(flying) -> 幽冥(nether) -> 金属(metal) -> 野兽(beast) -> 植物(plant)
   */
  const ELEMENTS = {
    plant: {
      id: "plant",
      name: "植物",
      color: "#39b85b",
      darkColor: "#1f7a38",
      bgColor: "#e2f9e7",
      beats: "flying",
      weakTo: "beast",
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="7" y="10" width="2" height="5" fill="#1f7a38"/><path d="M8 2h3v3h3v3H8z" fill="#39b85b"/><path d="M2 5h4v3H2z" fill="#6ee084"/><rect x="8" y="3" width="2" height="2" fill="#b6f7c2"/></svg>`,
    },
    flying: {
      id: "flying",
      name: "飞行",
      color: "#38a9e8",
      darkColor: "#1c6ca6",
      bgColor: "#e0f4ff",
      beats: "nether",
      weakTo: "plant",
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 10L8 3h6l-3 4h3l-5 6H2z" fill="#38a9e8"/><rect x="6" y="5" width="4" height="2" fill="#bde9ff"/><rect x="3" y="11" width="5" height="2" fill="#1c6ca6"/></svg>`,
    },
    nether: {
      id: "nether",
      name: "幽冥",
      color: "#8c52e8",
      darkColor: "#4f2699",
      bgColor: "#f0e6ff",
      beats: "metal",
      weakTo: "flying",
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M8 1l2 4h3l-1 4 2 4H2l2-4-1-4h3z" fill="#8c52e8"/><rect x="6" y="7" width="1" height="2" fill="#ffdf4d"/><rect x="9" y="7" width="1" height="2" fill="#ffdf4d"/><rect x="7" y="3" width="2" height="2" fill="#d3b8ff"/></svg>`,
    },
    metal: {
      id: "metal",
      name: "金属",
      color: "#7b93ad",
      darkColor: "#42576e",
      bgColor: "#e9eff5",
      beats: "beast",
      weakTo: "nether",
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M3 2h10v6l-5 6-5-6z" fill="#7b93ad"/><rect x="5" y="4" width="6" height="4" fill="#d4e4f5"/><rect x="7" y="8" width="2" height="4" fill="#42576e"/></svg>`,
    },
    beast: {
      id: "beast",
      name: "野兽",
      color: "#e67b2e",
      darkColor: "#9c4614",
      bgColor: "#ffefe0",
      beats: "plant",
      weakTo: "metal",
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="3" width="3" height="8" fill="#e67b2e"/><rect x="7" y="2" width="3" height="10" fill="#e67b2e"/><rect x="11" y="4" width="3" height="7" fill="#e67b2e"/><rect x="4" y="10" width="8" height="4" fill="#9c4614"/><rect x="7" y="3" width="2" height="3" fill="#ffd29d"/></svg>`,
    },
    normal: {
      id: "normal",
      name: "普通",
      color: "#998f80",
      darkColor: "#5c5448",
      bgColor: "#f3efe6",
      beats: null,
      weakTo: null,
      svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="4" width="8" height="8" fill="#998f80"/><rect x="6" y="6" width="4" height="4" fill="#f5efe2"/></svg>`,
    },
  };

  function getEffectiveness(attackEl, defenderEl) {
    if (!attackEl || !defenderEl || attackEl === "normal" || defenderEl === "normal") {
      return { mult: 1.0, label: "一般", tag: "neutral" };
    }
    const atkInfo = ELEMENTS[attackEl];
    if (!atkInfo) return { mult: 1.0, label: "一般", tag: "neutral" };
    if (atkInfo.beats === defenderEl) {
      return { mult: 1.5, label: "克制!", tag: "super" };
    }
    if (atkInfo.weakTo === defenderEl) {
      return { mult: 0.75, label: "微弱", tag: "weak" };
    }
    return { mult: 1.0, label: "一般", tag: "neutral" };
  }

  PK.ELEMENTS = ELEMENTS;
  PK.getEffectiveness = getEffectiveness;
})(window);
