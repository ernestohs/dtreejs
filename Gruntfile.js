module.exports = function(grunt) {

  // Project configuration.
  grunt.initConfig({
    pkg: grunt.file.readJSON('package.json'),
    
    eslint: {
      target: ['src/**/*.js', 'test/**/*.js', 'benchmark/**/*.js', 'Gruntfile.js']
    },
    
    babel: {
      options: {
        presets: ['es2015']
      },
      dist: {
        files: {
          'dist/dtree.js': 'src/dtree.js'
        }
      }
    },
    
    uglify: {
      options: {
        banner: '/*! <%= pkg.name %> <%= pkg.version %> | (c) <%= grunt.template.today("yyyy") %> <%= pkg.author %> | <%= pkg.license %> License */\n'
      },
      build: {
        src: 'dist/dtree.js',
        dest: 'dist/dtree.min.js'
      }
    }
  });

  // Load the plugins that provide the tasks.
  grunt.loadNpmTasks('grunt-eslint');
  grunt.loadNpmTasks('grunt-babel');
  grunt.loadNpmTasks('grunt-contrib-uglify');

  // Default task(s).
  grunt.registerTask('default', ['eslint', 'babel', 'uglify']);
  grunt.registerTask('build', ['eslint', 'babel', 'uglify']);

};
