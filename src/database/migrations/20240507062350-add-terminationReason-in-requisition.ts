'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add designation column
    await queryInterface.addColumn('Requisitions', 'terminationReason', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove designation column
    await queryInterface.removeColumn('Requisitions', 'terminationReason');
  },
};
