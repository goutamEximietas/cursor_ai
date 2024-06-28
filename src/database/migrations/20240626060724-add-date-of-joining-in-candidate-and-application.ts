'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add dateOfJoining column in candidate and application
    await queryInterface.addColumn('Candidates', 'dateOfJoining', {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'dateOfJoining', {
        type: Sequelize.DATEONLY,
        allowNull: true,
      });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove dateOfJoining column in candidate and application 
    await queryInterface.removeColumn('Candidates', 'dateOfJoining');
    await queryInterface.removeColumn('Applications', 'dateOfJoining');
  },
};