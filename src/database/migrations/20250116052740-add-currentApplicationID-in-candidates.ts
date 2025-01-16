'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // add currentApplicationID in candidates
    await queryInterface.addColumn('Candidates', 'currentApplicationID', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Remove currentApplicationID column
    await queryInterface.removeColumn('Candidates', 'currentApplicationID');
  },
};
