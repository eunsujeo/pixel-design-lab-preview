// CHAR-01 · Claude's character acting brief, exposed as discrete, held poses.
// Angles are absolute angles of each limb segment. A frame starts from its
// character's stance for this clip; it never inherits from the previous frame.
(() => {
  'use strict';

  function clip(view, loop, stance, keys) {
    const frames = keys.map(([dur, pose = {}]) => {
      const frame = { view, ...stance, ...pose, dur };
      for (const part of ['arms', 'legs', 'head', 'face']) {
        if (stance[part] && pose[part]) frame[part] = { ...stance[part], ...pose[part] };
      }
      return frame;
    });
    return { loop, frames };
  }

  const front = (stance, keys) => clip('front', true, stance, keys);
  const side = (stance, keys) => clip('side', true, stance, keys);
  const finish = (stance, keys) => clip('front', false, stance, keys);
  const pair = (L, R) => ({ L, R });
  const pockets = pair([14, -39], [18, -40]);
  const hips = pair([36, -52], [36, -52]);
  const folded = pair([12, -91], [19, -107]);

  // Four keys describe one step: contact, weight acceptance, passing, release.
  // Swap only the moving limbs for the opposite step (never mirror the artwork).
  // In side view R is the near limb. The planted heel remains grounded; the
  // illustrator's renderer lowers the pelvis from the bent leg geometry.
  function gait(config) {
    const frames = [];
    for (const nearLeads of [true, false]) {
      for (const key of config.keys) {
        const [dur, leadLeg, trailLeg, backArm, frontArm, air, squash, hair, cloth, nod] = key;
        const legs = nearLeads ? pair(trailLeg, leadLeg) : pair(leadLeg, trailLeg);
        const arms = nearLeads ? pair(frontArm, backArm) : pair(backArm, frontArm);
        if (config.pocket) arms.L = config.pocket;
        frames.push({
          dur, view: 'side', lean: config.lean, head: { tilt: config.tilt + nod },
          face: config.face, legs, arms, air, squash, hair, cloth,
          ...(config.dust && !air && squash < -1 ? { fx: [['dust', .3]] } : {}),
        });
      }
    }
    return { loop: true, frames };
  }

  // WALK · A tucked far hand, a brisk cardigan sweep, and a heavy heel strike.
  const hangyeolWalk = gait({
    lean: 5, tilt: 5, face: { mouth: 'smile' }, pocket: [7, 68],
    keys: [
      [170, [36, 24], [-27, -42], [-13, -1], [13, 32], 0, 0, 0, 1, -2],
      [115, [25, -5], [-15, -61], [-9, 3], [10, 29], 0, -1, -1, 0, 2],
      [118, [5, 3], [15, -83], [0, 12], [0, 18], 0, 0, 0, -1, 0],
      [140, [-20,-25], [40, 4], [10, 28], [-12, 3], 0, 1, 1, 0, -2],
    ],
  });
  const soiWalk = gait({
    lean: 3, tilt: 0, face: { eyes: 'open', mouth: 'smile' },
    keys: [
      [105, [28, 19], [-23, -37], [-27, 3], [27, 70], 0, 0, 1, -1, -2],
      [85, [19, -9], [-12, -56], [-19, 20], [19, 66], 0, -1, 2, 0, 2],
      [83, [6, 3], [16, -78], [2, 32], [-1, 29], 0, 0, 0, 2, 0],
      [90, [-18, -22], [33, 6], [21, 64], [-24, 11], 0, 1, -2, 1, -2],
    ],
  });
  const daonWalk = gait({
    lean: 4, tilt: -1, face: { mouth: 'smile' },
    keys: [
      [160, [31, 16], [-24, -40], [-32, -7], [33, 56], 0, -1, 1, 1, -3],
      [135, [30, -18], [-12, -64], [-23, 8], [22, 50], 0, -2, -2, -1, 7],
      [114, [7, 5], [18, -76], [2, 24], [1, 23], 0, 0, -1, 0, 1],
      [125, [-19, -23], [40, 6], [26, 58], [-27, 0], 0, 1, 2, 1, -3],
    ],
  });

  // RUN · Bent elbows, gathered knees and two real flight poses per cycle.
  const hangyeolRun = gait({
    lean: 20, tilt: 3, face: { mouth: 'open' },
    keys: [
      [95, [52, 26], [-26, -94], [-43, 25], [44, 111], 0, 0, 2, 2, -3],
      [78, [46, -36], [-13, -120], [-32, 35], [34, 100], 0, -1, 1, 2, 5],
      [75, [-12, -36], [67, -46], [8, 75], [-9, 49], 1, 1, 2, 1, 0],
      [110, [-36,-64], [64, 6], [47, 117], [-45, 18], 2, 1, 2, 2, -4],
    ],
  });
  const soiRun = gait({
    lean: 13, tilt: 0, face: { eyes: 'open', brows: 'down' },
    keys: [
      [76, [45, 12], [-25, -86], [-34, 42], [41, 121], 0, 0, 2, 1, -1],
      [70, [40, -37], [-4, -111], [-28, 52], [30, 118], 0, -1, 1, 2, 3],
      [65, [-14, -31], [65, -47], [8, 90], [-8, 70], 1, 0, 2, 1, 0],
      [79, [-28,-58], [61, 2], [40, 123], [-36, 45], 2, 1, 2, 2, -2],
    ],
  });
  const daonRun = gait({
    lean: 14, tilt: 1, face: { brows: 'up', mouth: 'open' }, dust: true,
    keys: [
      [105, [58, 20], [-28, -97], [-46, 22], [48, 134], 0, -1, 1, 2, -3],
      [100, [57, -51], [-9, -119], [-36, 34], [35, 124], 0, -2, -2, 0, 7],
      [80, [-14, -39], [74, -47], [12, 85], [-11, 56], 1, 1, -1, 1, -1],
      [98, [-36, -70], [77, -4], [51, 139], [-48, 24], 2, 0, 1, 2, -3],
    ],
  });

  const hangyeol = {
    idle: front({ arms: pockets, face: { mouth:'smile' }, head: { tilt:2 } }, [
      [710], [330, { squash:1, head:{tilt:0}, hair:1 }],
      [650, { squash:1, head:{tilt:-2}, cloth:1 }],
      [230, { head:{tilt:3}, hair:-1 }], [95, { face:{eyes:'closed'}, head:{tilt:4,dy:1} }],
      [410, { face:{eyes:'half'}, head:{tilt:2}, cloth:-1 }], [730],
    ]),
    walking: hangyeolWalk,
    running: hangyeolRun,
    loading: front({ arms:pockets, lean:-5, face:{eyes:'up',mouth:'flat'}, head:{tilt:-4} }, [
      [420, {legs:{R:[13,-18]}, fx:[['dots',0]]}],
      [110, {legs:{R:[26,-35]}, hair:1, head:{tilt:-6}}],
      [135, {legs:{R:[8,0]}, squash:-1, cloth:1, fx:[['dots',.35]]}],
      [185, {legs:{R:[23,-29]}, face:{eyes:'right'}, head:{tilt:2}}],
      [130, {legs:{R:[8,0]}, head:{tilt:4}, squash:-1, fx:[['dots',.7]]}],
      [650, {legs:{R:[11,-8]}, head:{tilt:-1}, face:{eyes:'half'}, cloth:-1}],
    ]),
    working: side({ legs:pair([78,2],[89,0]), arms:pair([47,77],[38,92]), lean:14,
      head:{tilt:9}, prop:'laptop', face:{eyes:'down'} }, [
      [290, {arms:{R:[40,72]}}], [170, {arms:{L:[42,94],R:[48,65]}, head:{tilt:12}, hair:1}],
      [210, {arms:{L:[48,69],R:[38,91]}, squash:-1}],
      [350, {arms:{R:[32,100]}, head:{tilt:2}, face:{eyes:'open'}, cloth:1}],
      [570, {lean:8, head:{tilt:-6}, arms:{R:[14,121]}, face:{eyes:'up'}}],
      [210, {lean:11, arms:{R:[31,108]}, head:{tilt:3}, face:{eyes:'half'}, hair:-1}],
    ]),
    thinking: front({ arms:pockets, lean:-4, face:{eyes:'up'}, head:{tilt:-6} }, [
      [360, {arms:{R:[32,-126]}}], [290, {arms:{R:[92,-138]}, head:{tilt:4}, face:{brows:'up'}}],
      [160, {arms:{R:[109,-154]}, head:{tilt:9}, hair:1}],
      [125, {arms:{R:[99,-169]}, head:{tilt:7}, hair:-1}],
      [180, {arms:{R:[110,-151]}, head:{tilt:10}, hair:1}],
      [580, {arms:{R:[101,-161]}, head:{tilt:5}, face:{eyes:'right'}, fx:[['q',.7]]}],
      [280, {arms:{R:[54,-115]}, head:{tilt:-3}}],
    ]),
    searching: side({ arms:pair([6,63],[7,62]), legs:pair([-7,-4],[7,7]), lean:4,
      head:{tilt:3}, face:{eyes:'right'} }, [
      [520, {head:{tilt:-7}}], [250, {lean:11, head:{tilt:9,dy:1}, face:{eyes:'down'}, hair:1}],
      [420, {lean:15, head:{tilt:15}, face:{eyes:'half'}, cloth:1}],
      [190, {view:'front', lean:0, arms:pockets, head:{tilt:1}, face:{eyes:'left'}, hair:-1}],
      [500, {flip:true, lean:9, head:{tilt:-6}, face:{eyes:'right'}}],
      [250, {view:'front', arms:pockets, head:{tilt:-4}, face:{eyes:'right'}, cloth:-1}],
    ]),
    sleeping: front({ arms:pockets, head:{tilt:2,dy:1}, face:{eyes:'closed'} }, [
      [580, {head:{tilt:4,dy:1}}], [430, {lean:4, head:{tilt:11,dy:2}, squash:-1,hair:1}],
      [510, {lean:8, head:{tilt:18,dy:2}, legs:{L:[12,-11]}, squash:-2, cloth:1, fx:[['zzz',.5]]}],
      [120, {lean:-3, head:{tilt:-10,dy:-1}, arms:{R:[35,-8]}, face:{eyes:'wide',mouth:'o'}, hair:-2}],
      [200, {head:{tilt:-4}, arms:{R:[20,-25]}, face:{eyes:'half'}, cloth:-1}],
      [510, {head:{tilt:1}, face:{eyes:'half'}}],
    ]),
    success: finish({arms:pockets, face:{mouth:'smile'}}, [
      [180, {head:{tilt:2}, face:{eyes:'down'}}],
      [140, {head:{dy:2,tilt:6}, arms:{R:[22,-88]}, squash:-1}],
      [170, {head:{dy:-1,tilt:-3}, arms:{R:[69,-174]}, face:{eyes:'happy'}, hair:1}],
      [380, {arms:{R:[59,-169]}, head:{tilt:-4}, cloth:1}],
      [260, {arms:{R:[48,-174]}, face:{eyes:'half'}, head:{tilt:3}}],
      [600, {arms:{R:[53,-172]}, head:{tilt:2},face:{eyes:'happy'}}],
    ]),
    error: finish({arms:pockets, head:{tilt:-3}, face:{brows:'worry', mouth:'wavy'}}, [
      [270, {squash:1, face:{eyes:'wide',mouth:'o'}}],
      [430, {face:{eyes:'left'}, head:{tilt:-5}}],
      [205, {arms:{R:[42,-118]}, lean:4, face:{eyes:'half'}}],
      [180, {arms:{R:[93,-158]}, lean:7, head:{tilt:8,dy:1}, hair:1, fx:[['sweat',.25]]}],
      [460, {arms:{R:[90,-157]}, head:{tilt:12,dy:2}, squash:-1, face:{eyes:'closed'},fx:[['sweat',.7]]}],
      [540, {arms:{R:[69,-142]}, lean:6, head:{tilt:8}, face:{eyes:'half'}}],
    ]),
    celebration: finish({arms:pockets,face:{mouth:'smile'}}, [
      [220, {legs:pair([12,-13],[12,-13]), squash:-1, head:{dy:1}}],
      [230, {arms:pair([47,61],[50,70]), head:{tilt:-3}}],
      [240, {arms:pair([91,130],[98,139]), head:{dy:-1}, hair:1}],
      [300, {arms:pair([117,154],[130,149]), squash:-1, legs:pair([22,-24],[22,-24])}],
      [145, {arms:pair([139,168],[146,164]), air:2, legs:pair([11,-11],[17,-20]), squash:1, face:{eyes:'happy',mouth:'grin'}, hair:2}],
      [150, {arms:pair([111,149],[122,148]), squash:-2, legs:pair([24,-23],[22,-16]), cloth:2}],
      [500, {arms:pair([68,105],[102,147]), head:{tilt:-4}, face:{eyes:'happy'}, hair:-1}],
    ]),
  };

  const soi = {
    idle: front({ legs:pair([-2,0],[16,4]), arms:pair([6,10],[13,-25]),
      lean:-4, face:{mouth:'smile'} }, [
      [460], [100, {face:{eyes:'closed'}, hair:-1}],
      [145, {arms:{R:[41,-81]}, head:{tilt:5}, face:{eyes:'right'}}],
      [140, {arms:{R:[96,-153]}, head:{tilt:9,dy:1}, face:{eyes:'half'}, cloth:-1}],
      [125, {arms:{R:[109,-143]}, head:{tilt:-3}, hair:2}],
      [150, {arms:{R:[40,-64]}, head:{tilt:-4}, hair:-1, cloth:1}],
      [350, {face:{eyes:'open'}, head:{tilt:-2}}],
    ]),
    walking: soiWalk,
    running: soiRun,
    loading: front({ arms:folded, lean:3, legs:pair([13,3],[0,0]),
      face:{eyes:'down'}, head:{tilt:6} }, [
      [260, {arms:{R:[30,-117]}, head:{dy:1,tilt:10}}],
      [125, {arms:{L:[19,-110],R:[26,-98]}, squash:-1, cloth:1}],
      [100, {arms:{L:[13,-91],R:[24,-116]}, head:{tilt:7}}],
      [120, {arms:{L:[19,-110],R:[24,-102]}, hair:1}],
      [165, {arms:{L:[8,-86],R:[31,-131]}, lean:6, head:{tilt:13,dy:1}}],
      [300, {head:{tilt:-4}, face:{eyes:'up',brows:'up'}, hair:-1}],
      [145, {head:{tilt:2}, face:{eyes:'closed'}, cloth:-1}],
    ]),
    working: side({ legs:pair([-7,-5],[11,6]), lean:6, head:{tilt:8},
      arms:pair([45,107],[32,85]), prop:'book', face:{eyes:'down',brows:'down'} }, [
      [165, {arms:{L:[41,112]}}], [80, {arms:{L:[54,88]}, head:{tilt:10}, hair:1}],
      [75, {arms:{L:[49,102]}, cloth:1}], [95, {arms:{L:[61,83],R:[38,83]}, head:{tilt:12}}],
      [140, {arms:{L:[52,126],R:[34,93]}, lean:5, head:{tilt:4}}],
      [140, {arms:{L:[67,132],R:[43,102]}, face:{eyes:'open'}, hair:-1}],
      [170, {arms:{L:[46,98],R:[35,89]}, head:{tilt:9}, cloth:-1}],
    ]),
    thinking: front({ arms:pair([6,-77],[11,-152]), lean:2,
      legs:pair([0,0],[12,-7]), face:{eyes:'up',brows:'up'} }, [
      [280, {head:{tilt:7}}], [175, {head:{tilt:12}, legs:{R:[23,-31]}, hair:-1}],
      [115, {head:{tilt:8}, legs:{R:[7,3]}, squash:-1, face:{eyes:'closed'}}],
      [170, {head:{tilt:-5}, arms:{R:[4,-149]}, lean:-2, face:{eyes:'left'}, hair:2}],
      [190, {head:{tilt:-10}, legs:{R:[21,-32]}, arms:{R:[0,-156]}, cloth:1}],
      [105, {head:{tilt:-7}, legs:{R:[7,3]}, squash:-1, hair:-1}],
      [250, {head:{tilt:2}, face:{eyes:'right'}}],
    ]),
    searching: side({ arms:pair([-8,22],[62,141]), lean:12, legs:pair([-9,-10],[14,3]),
      head:{tilt:-3}, prop:'lens', face:{eyes:'right',brows:'up'} }, [
      [260, {lean:12}], [140, {lean:19, head:{tilt:7}, arms:{R:[74,124]}, cloth:2,hair:1}],
      [220, {lean:23, head:{tilt:11}, arms:{R:[72,117]}, face:{eyes:'down'}}],
      [100, {view:'front', lean:-4, head:{tilt:4}, arms:pair([4,5],[76,-143]), legs:pair([0,0],[18,-9]), hair:2}],
      [200, {flip:true,lean:15,head:{tilt:-11},arms:{R:[67,143]}, hair:-2, cloth:1}],
      [180, {flip:true,lean:19,head:{tilt:5},arms:{R:[72,125]}, hair:1}],
      [100, {view:'front', lean:2, head:{tilt:-2}, arms:pair([4,8],[57,-110]), hair:2,cloth:-1}],
    ]),
    sleeping: side({ legs:pair([89,-59],[106,-66]), arms:pair([21,124],[28,133]),
      lean:16, head:{tilt:11,dy:1}, face:{eyes:'closed'}, hair:-1 }, [
      [520, {head:{tilt:12,dy:1}}],
      [300, {lean:20, head:{tilt:16,dy:2}, arms:{R:[23,146]}, squash:-1,cloth:1}],
      [500, {lean:22, head:{tilt:20,dy:2}, squash:-2, hair:-2, fx:[['zzz',.25]]}],
      [300, {lean:17, head:{tilt:16,dy:1}, legs:{R:[100,-60]}, fx:[['zzz',.8]]}],
      [430, {lean:13, head:{tilt:9}, arms:{R:[31,121]}, squash:1, hair:0}],
      [220, {lean:15, head:{tilt:12}, hair:-1}],
    ]),
    success: finish({face:{mouth:'smile'}, legs:pair([10,0],[4,0])}, [
      [140, {arms:pair([23,-95],[25,-101]), head:{tilt:3}}],
      [90, {arms:pair([41,-93],[43,-96]), squash:-1, face:{eyes:'happy'}}],
      [95, {arms:pair([7,-98],[8,-99]), hair:1}],
      [95, {arms:pair([35,-93],[37,-91]), legs:pair([20,-25],[19,-26]), squash:-2}],
      [145, {arms:pair([9,-103],[8,-104]), legs:pair([6,-15],[24,-53]), air:2, squash:1, face:{eyes:'happy',mouth:'grin'}, hair:2}],
      [100, {arms:pair([26,-98],[29,-93]), legs:pair([24,-20],[19,-18]), squash:-2, cloth:2, hair:-1}],
      [420, {arms:pair([8,-103],[9,-96]), head:{tilt:-4}, face:{eyes:'happy'}}],
    ]),
    error: finish({arms:hips,face:{brows:'worry',mouth:'wavy'}}, [
      [150, {head:{tilt:4}, face:{eyes:'wide',mouth:'o'}}],
      [120, {head:{tilt:-11}, lean:-4, face:{eyes:'right'}, hair:2}],
      [120, {head:{tilt:10}, lean:4, face:{eyes:'left'}, hair:-2, cloth:1}],
      [135, {head:{tilt:-7}, lean:-2, face:{eyes:'closed'}, hair:1}],
      [190, {head:{tilt:3,dy:1}, squash:1, face:{eyes:'half',mouth:'o'}}],
      [260, {head:{dy:2,tilt:6}, arms:pair([22,-40],[28,-44]), squash:-2, face:{eyes:'closed',mouth:'flat'}, cloth:-1}],
      [460, {head:{tilt:5}, arms:hips, face:{eyes:'open',mouth:'flat'}}],
    ]),
    celebration: finish({face:{mouth:'grin',eyes:'happy'}}, [
      [145, {arms:pair([38,-75],[28,-77]), legs:pair([16,-21],[17,-18]), squash:-1, head:{tilt:-4}}],
      [105, {arms:pair([78,98],[66,86]), legs:pair([3,0],[29,-44]), air:1, lean:4, hair:-2}],
      [95, {view:'side',arms:pair([36,107],[-11,65]), legs:pair([5,-12],[45,-68]), air:2, hair:2, cloth:2}],
      [90, {flip:true,arms:pair([46,-49],[42,-44]), legs:pair([33,-58],[7,-8]), air:2, hair:2, cloth:2}],
      [95, {view:'side',flip:true,arms:pair([36,113],[2,89]), legs:pair([40,-54],[1,-14]), air:1, hair:2, cloth:1}],
      [120, {arms:pair([101,136],[73,111]), legs:pair([23,-28],[18,-25]), squash:-2, hair:-2, cloth:-2}],
      [480, {arms:pair([56,72],[117,154]), head:{tilt:-7}, legs:pair([0,0],[16,-21]), hair:1, fx:[['note',.7]]}],
    ]),
  };

  const daon = {
    idle: front({arms:hips, legs:pair([8,3],[8,3]),face:{mouth:'smile'}}, [
      [450, {squash:-1,head:{dy:1}}], [280, {squash:0,arms:pair([42,-58],[42,-58]),head:{tilt:-3}}],
      [440, {squash:1,arms:pair([48,-66],[48,-66]),hair:2,head:{dy:-1}}],
      [170, {head:{tilt:8,dy:1},hair:-1,face:{eyes:'happy'},cloth:1}],
      [120, {squash:-1,head:{tilt:4,dy:1},hair:-2,face:{eyes:'closed'}}],
      [450, {squash:-1,head:{tilt:-1},cloth:-1}],
    ]),
    walking: daonWalk,
    running: daonRun,
    loading: front({arms:hips,face:{mouth:'smile'}}, [
      [340, {lean:-8,legs:pair([2,0],[21,-13]),head:{tilt:4}}],
      [170, {lean:-5,legs:pair([11,-11],[19,-8]),arms:{R:[38,-31]},squash:-1,hair:-1}],
      [155, {lean:2,legs:pair([17,-8],[11,-8]),arms:pair([31,-38],[39,-38]),head:{tilt:-1},squash:-2,cloth:-1}],
      [265, {lean:8,legs:pair([21,-13],[2,0]),head:{tilt:-4},squash:1,hair:2,face:{eyes:'left'}}],
      [240, {lean:8,legs:pair([21,-13],[2,0]),arms:{L:[37,-31]},head:{tilt:-1},face:{eyes:'happy'}}],
      [160, {lean:3,legs:pair([16,-8],[12,-12]),squash:-1,hair:-2,cloth:1}],
      [140, {lean:-3,legs:pair([12,-9],[17,-8]),head:{tilt:3}}],
    ]),
    working: side({ legs:pair([86,2],[91,-5]), lean:9, head:{tilt:5}, arms:pair([39,83],[49,80]),
      prop:'laptop',face:{eyes:'down',brows:'down'} }, [
      [180, {arms:{L:[34,118],R:[62,63]}}], [135, {arms:{L:[62,59],R:[33,118]},lean:12,squash:-1,hair:-1}],
      [160, {arms:{L:[38,102],R:[58,70]},lean:8,hair:1}],
      [215, {arms:{L:[54,78],R:[51,140]},lean:0,head:{tilt:-8},face:{eyes:'open'},squash:1}],
      [105, {arms:{L:[56,71],R:[77,54]},lean:18,head:{tilt:13,dy:1},squash:-2,hair:-2,cloth:1}],
      [160, {arms:{R:[57,81]},lean:11,head:{tilt:6},hair:2}],
      [300, {arms:pair([37,89],[42,91]),lean:4,head:{tilt:0},face:{eyes:'happy',mouth:'smile'}}],
    ]),
    thinking: front({arms:folded,legs:pair([10,3],[9,1]),face:{eyes:'up',brows:'up'}}, [
      [320, {head:{tilt:-4},squash:1}],
      [280, {lean:-7,head:{tilt:-13,dy:1},arms:{R:[27,-118]},face:{eyes:'right'},hair:-1}],
      [440, {lean:-10,head:{tilt:-18,dy:1},squash:-1,fx:[['q',.2]]}],
      [175, {lean:-2,head:{tilt:-4},face:{eyes:'closed'},hair:1,cloth:1}],
      [310, {lean:6,head:{tilt:14},arms:{L:[21,-111]},squash:1,hair:2,fx:[['q',.8]]}],
      [330, {lean:3,head:{tilt:7},face:{eyes:'left'},hair:0}],
    ]),
    searching: side({arms:pair([-1,19],[18,42]),legs:pair([-6,-9],[14,5]),
      head:{tilt:9},face:{eyes:'down',brows:'up'}}, [
      [230, {lean:13,arms:{R:[37,43]}}],
      [270, {lean:24,head:{tilt:15,dy:1},legs:pair([23,-24],[35,-21]),arms:pair([9,16],[19,33]),squash:-1,hair:1}],
      [400, {lean:29,head:{tilt:18,dy:1},legs:pair([29,-34],[43,-27]),arms:pair([12,19],[23,38]),squash:-2,cloth:2}],
      [150, {lean:15,legs:pair([14,-18],[24,-12]),arms:{R:[35,92]},face:{eyes:'open'}}],
      [265, {lean:-6,head:{tilt:-15,dy:-1},arms:pair([-9,4],[78,147]),face:{eyes:'right'},squash:1,hair:2}],
      [420, {lean:0,head:{tilt:-10},arms:{R:[79,143]},face:{eyes:'half'},cloth:-1}],
      [165, {lean:6,head:{tilt:-2},arms:{R:[46,81]},hair:-1}],
    ]),
    sleeping: front({arms:pair([9,-42],[11,-47]),legs:pair([16,4],[14,2]),
      head:{tilt:-10},face:{eyes:'closed',mouth:'open'}}, [
      [500, {squash:-1,head:{tilt:-5,dy:1}}],
      [350, {squash:0,head:{tilt:-11},arms:{R:[15,-66]},hair:1}],
      [510, {squash:1,head:{tilt:-17,dy:-1},arms:pair([18,-60],[19,-63]),hair:2,fx:[['zzz',.2]]}],
      [420, {squash:2,head:{tilt:-17,dy:-1},face:{mouth:'o'},fx:[['zzz',.7]]}],
      [240, {squash:-1,head:{tilt:-9},hair:-2,cloth:1}],
      [410, {squash:-2,head:{tilt:-6,dy:1},arms:pair([6,-29],[7,-34]),face:{mouth:'flat'}}],
    ]),
    success: finish({arms:hips,legs:pair([10,4],[10,4]),face:{mouth:'smile'}}, [
      [170, {head:{tilt:3},face:{eyes:'wide',mouth:'o'}}],
      [145, {arms:pair([47,-98],[47,-98]),legs:pair([22,-20],[21,-21]),squash:-2,head:{dy:1},hair:-1}],
      [105, {arms:pair([84,116],[86,116]),squash:1,head:{dy:-1},hair:1}],
      [235, {arms:pair([122,171],[123,172]),squash:2,face:{eyes:'happy',mouth:'grin'},hair:2,fx:[['spark',.2]]}],
      [175, {arms:pair([113,154],[116,153]),squash:-1,head:{tilt:5},hair:-2,fx:[['spark',.7]]}],
      [540, {arms:pair([108,146],[115,151]),head:{tilt:-4},face:{eyes:'happy',mouth:'grin'}}],
    ]),
    error: finish({arms:hips,legs:pair([10,4],[11,3]),face:{brows:'worry',mouth:'o'}}, [
      [150, {squash:1,arms:pair([51,49],[54,52]),face:{eyes:'wide'},fx:[['bang',.15]]}],
      [160, {arms:pair([97,145],[101,141]),lean:-4,head:{tilt:-6},hair:2,fx:[['bang',.55]]}],
      [205, {arms:pair([115,-164],[114,-164]),legs:pair([20,-14],[18,-12]),head:{dy:1},face:{eyes:'wide',mouth:'open'}}],
      [310, {arms:pair([100,-162],[103,-162]),squash:-2,head:{tilt:5,dy:2},face:{eyes:'closed',mouth:'wavy'},hair:-2}],
      [250, {arms:pair([68,-91],[70,-90]),squash:-1,head:{dy:2},face:{eyes:'down'},cloth:-1}],
      [520, {arms:pair([13,7],[13,7]),squash:-2,head:{tilt:6,dy:1},face:{eyes:'half',mouth:'frown'}}],
    ]),
    celebration: finish({legs:pair([11,4],[12,3]),face:{mouth:'grin',eyes:'happy'}}, [
      [165, {arms:pair([35,-44],[32,-47]),squash:-1}],
      [155, {arms:pair([20,-75],[20,-72]),legs:pair([31,-30],[30,-31]),squash:-2,head:{dy:1},hair:-2}],
      [110, {arms:pair([80,104],[84,100]),legs:pair([27,10],[30,8]),air:1,squash:1,hair:-1,cloth:1}],
      [190, {arms:pair([122,144],[131,145]),legs:pair([39,51],[43,53]),air:4,squash:1,head:{tilt:-4},hair:2,fx:[['star',.3]]}],
      [95, {arms:pair([99,121],[103,124]),legs:pair([24,11],[27,9]),air:2,hair:2,cloth:2,fx:[['star',.75]]}],
      [165, {arms:pair([64,87],[66,90]),legs:pair([30,-35],[30,-31]),squash:-2,head:{dy:1},hair:-2,fx:[['dust',.2]]}],
      [190, {arms:pair([90,114],[100,121]),squash:1,hair:2,cloth:-1}],
      [540, {arms:pair([67,88],[96,126]),head:{tilt:4},face:{eyes:'happy',mouth:'grin'}}],
    ]),
  };

  window.CHAR_MOTION = { hangyeol, soi, daon };
})();
