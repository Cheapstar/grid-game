import { defaultClientConditions } from 'vite';

export default ({mode}) => {
  const sprites = mode === 'sprites';
  const server={fs:{allow:['.','../concept','../program/client','../node_modules'],deny:['.env','.env.*','**/*.{crt,pem,key}','**/.git/**','**/target/**','**/.clock/**','**/*keypair*.json','**/*.sqlite*']}};
  return {
    root:'frontend', envDir:'..', server,
    // Only the optional atlas build uses frontend/public. Clear stale atlases
    // when switching back to live characters in the shared output directory.
    publicDir: sprites ? 'public' : false,
    build:{outDir:'../dist', emptyOutDir:true},
    resolve: {conditions: sprites ? ['sprites', ...defaultClientConditions] : defaultClientConditions},
    plugins: [{
      name: 'character-renderer-boundary',
      apply: 'build',
      generateBundle() {
        const ids = [...this.getModuleIds()];
        const forbidden = /\/server\/|\/duel\/(worker|operator|referee)\.|\/tools\/sprite-baker\/|\/playwright/;
        const live = /\/src\/(character\/(live-|rig\.|rig-overlay|hierarchy|skeleton|humanoid3d|animator|locomotion|ragdoll|wardrobe|head|hands|cloth|geometry|cel-shader)|characters\/(worker\/(clips|paint|techniques)|staff-paint))/;
        const atlas = /\/src\/sprites\/(actors|pages|clips|motion)\.js$/;
        const excluded = sprites ? live : atlas;
        const actors = sprites ? '/src/sprites/actors.js' : '/src/character/live-actors.js';
        const leaked = ids.filter(id => forbidden.test(id) || excluded.test(id));
        if (leaked.length || !ids.some(id => id.endsWith(actors))) {
          this.error('Expected ' + actors + ' with no conflicting modules. Unexpected imports: ' + leaked.join(', '));
        }
      },
    }],
  };
};
