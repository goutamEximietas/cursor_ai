'use strict';

module.exports = {
    up: async (queryInterface:any, Sequelize:any) => {
        // Add currentApplicationStatus column
        await queryInterface.addColumn('Candidates', 'currentApplicationStatus', {
          type: Sequelize.STRING,
          allowNull: false,
          defaultValue: ""
        });
      },
    
      down: async (queryInterface:any, Sequelize:any) => {
        // Remove currentApplicationStatus column
        await queryInterface.removeColumn('Candidates', 'currentApplicationStatus');
      }
};