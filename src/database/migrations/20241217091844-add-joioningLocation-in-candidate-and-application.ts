'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add joiningLocation to Candidates
    await queryInterface.addColumn('Candidates', 'joiningLocation', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // Add joiningLocation to Applications
    await queryInterface.addColumn('Applications', 'joiningLocation', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove joiningLocation from Candidates
    await queryInterface.removeColumn('Candidates', 'joiningLocation');

    // Remove joiningLocation from Applications
    await queryInterface.removeColumn('Applications', 'joiningLocation');
  },
};
