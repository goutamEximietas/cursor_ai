'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add verticals column
    await queryInterface.addColumn('BusinessUnits', 'verticals', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: ['Default'],
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Remove verticals column
    await queryInterface.removeColumn('BusinessUnits', 'verticals');
  },
};
