import { defaultClientConditions } from 'vite';

export default ({command, mode}) => {
  const sprites = mode === 'sprites' || (command === 'build' && mode !== 'live');
  const server={fs:{deny:['.env','.env.*','**/*.{crt,pem,key}','**/.git/**','**/target/**','**/.clock/**','**/*keypair*.json','**/*.sqlite*']}};
  if (!sprites) return {server};
  return {
    server,
    resolve: {conditions: ['sprites', ...defaultClientConditions]},
    plugins: [{
      name: 'sprite-production-boundary',
      apply: 'build',
      generateBundle() {
        const ids = [...this.getModuleIds()];
        const forbidden = /\/server\/|\/duel\/(worker|operator|referee)\.|\/tools\/sprite-baker\/|\/playwright|\/src\/(character\/(live-|rig\.|rig-overlay|hierarchy|skeleton|humanoid3d|animator|locomotion|ragdoll|wardrobe|head|hands|cloth|geometry|cel-shader)|characters\/(worker\/(clips|paint|techniques)|staff-paint))/;
        const leaked = ids.filter(id => forbidden.test(id));
        if (leaked.length || !ids.some(id => id.endsWith('/src/sprites/actors.js'))) {
          this.error('Invalid sprite graph: ' + leaked.join(', '));
        }
      },
    }],
  };
};
