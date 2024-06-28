'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add source column in candidate and application
    await queryInterface.addColumn('Candidates', 'source', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue:"HR-Recruiter has added"
    });
    await queryInterface.addColumn('Applications', 'source', {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue:"HR-Recruiter has added"
      });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove source column in candidate and application 
    await queryInterface.removeColumn('Candidates', 'source');
    await queryInterface.removeColumn('Applications', 'source');
  },
};
